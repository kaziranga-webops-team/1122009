// /api/communities/join: a signed-in member asks to join one or more communities.
//
//   GET  ?slug=…  → { joined: boolean }   has this member already asked to join it?
//   POST { communities: slug[], name, region, phone, extra, declarations }
//
// The answers go to the "Join requests" spreadsheet through the communities'
// Apps Script web app (scripts/community-sheets.gs, URL in COMMUNITY_SHEET_URL):
// one row in "All requests" and one in each chosen community's own tab. A
// copy is kept in Firestore at communityJoins/{slug}_{uid} per community, so
// asking twice updates the same request there.
import { NextResponse } from "next/server";
import { adminDb } from "@/lib/portal/firebase/admin";
import { ApiError, requireUser } from "@/lib/portal/apiAuth";
import { communityBySlug } from "@/lib/communities/communities";
import {
  ALL_QUESTIONS,
  checkAnswers,
  cleanPhone,
  DECLARATIONS,
  FORM_COMMUNITY_NAME,
  SHEET_COLUMNS,
  type JoinAnswers,
} from "@/lib/communities/communityJoin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const clip = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");

export async function GET(req: Request) {
  try {
    const user = await requireUser(req);
    const params = new URL(req.url).searchParams;
    // ?mine=1 → every community this member has asked to join, with their answers
    if (params.get("mine") === "1") {
      const snap = await adminDb!.collection("communityJoins").where("uid", "==", user.uid).get();
      const joins = snap.docs.map((d) => {
        const j = d.data() as { slug: string; createdAt?: string; updatedAt?: string; form?: unknown };
        return { slug: j.slug, createdAt: j.createdAt ?? "", updatedAt: j.updatedAt ?? "", form: j.form ?? null };
      });
      joins.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      return NextResponse.json({ joins });
    }
    const slug = params.get("slug") || "";
    if (!communityBySlug(slug)) throw new ApiError(400, "Unknown community.");
    const doc = await adminDb!.collection("communityJoins").doc(`${slug}_${user.uid}`).get();
    return NextResponse.json({ joined: doc.exists });
  } catch (e) {
    if (e instanceof ApiError) return e.response;
    return NextResponse.json({ joined: false });
  }
}

/** Sends one row to the sheet. Throws when the sheet could not take it. */
async function appendToSheet(tabs: string[], row: Record<string, string>) {
  const url = process.env.COMMUNITY_SHEET_URL;
  if (!url) throw new Error("COMMUNITY_SHEET_URL is not set");
  const res = await fetch(url, {
    method: "POST",
    // text/plain keeps Apps Script from needing a CORS preflight; it reads the body as JSON
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ secret: process.env.COMMUNITY_SHEET_SECRET || "", tabs, columns: SHEET_COLUMNS, row }),
    redirect: "follow",
    cache: "no-store",
  });
  const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
  if (!res.ok || !data?.ok) throw new Error(data?.error || `Sheet answered HTTP ${res.status}`);
}

export async function POST(req: Request) {
  try {
    const user = await requireUser(req);
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const slugs = Array.isArray(body.communities) ? [...new Set(body.communities.filter((x): x is string => typeof x === "string"))].slice(0, 20) : [];
    const communities = slugs.map(communityBySlug).filter((c) => c !== undefined);

    // Only the form's own questions are read; anything else in the body is ignored.
    const rawExtra = (body.extra && typeof body.extra === "object" ? body.extra : {}) as Record<string, unknown>;
    const extra: JoinAnswers["extra"] = {};
    for (const f of ALL_QUESTIONS) {
      const v = rawExtra[f.id];
      extra[f.id] = Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").map((x) => x.slice(0, 80)) : clip(v, 300);
    }
    const answers: JoinAnswers = {
      communities: slugs,
      name: clip(body.name, 100),
      region: clip(body.region, 40),
      phone: clip(body.phone, 20),
      extra,
      declarations: Array.isArray(body.declarations) ? DECLARATIONS.map((_, i) => (body.declarations as unknown[])[i] === true) : [],
    };
    const errors = checkAnswers(answers);
    if (Object.keys(errors).length || communities.length !== slugs.length) throw new ApiError(400, Object.values(errors)[0] || "Unknown community.", { fields: errors });

    const now = new Date();
    // Has this member sent this form before? Heads see updates marked as such in the sheet.
    const before0 = (await Promise.all(slugs.map((s) => adminDb!.collection("communityJoins").doc(`${s}_${user.uid}`).get()))).some((d) => d.exists);
    const row: Record<string, string> = {
      Timestamp: now.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }),
      Email: user.email,
      "Full Name": answers.name,
      Region: answers.region,
      "Phone Number (WhatsApp preferably)": cleanPhone(answers.phone),
      "Which community would you like to join?": slugs.map((s) => FORM_COMMUNITY_NAME[s]).join(", "),
      DECLARATION: DECLARATIONS.join(", "),
      Source: before0 ? "Website (updated answers)" : "Website",
    };
    for (const f of ALL_QUESTIONS) {
      const v = extra[f.id];
      row[f.column] = Array.isArray(v) ? v.join(", ") : v;
    }

    const refs = slugs.map((s) => adminDb!.collection("communityJoins").doc(`${s}_${user.uid}`));
    const before = await Promise.all(refs.map((r) => r.get()));
    const mark = (sheet: string) => Promise.all(refs.map((r) => r.set({ sheet }, { merge: true })));
    await Promise.all(
      refs.map((ref, i) =>
        ref.set(
          { slug: slugs[i], uid: user.uid, email: user.email, answers: row, form: { communities: slugs, name: answers.name, region: answers.region, phone: answers.phone, extra }, sheet: "PENDING", updatedAt: now.toISOString(), ...(before[i].exists ? {} : { createdAt: now.toISOString() }) },
          { merge: true }
        )
      )
    );

    // The request is already saved; a sheet hiccup is logged and marked, not shown as a failure.
    try {
      await appendToSheet(communities.map((c) => c.name), row);
      await mark("SENT");
    } catch (err) {
      console.error("[communities/join] sheet", err);
      await mark("FAILED");
    }

    return NextResponse.json({ ok: true, again: before.some((b) => b.exists) });
  } catch (e) {
    if (e instanceof ApiError) return e.response;
    console.error("[communities/join]", e);
    return NextResponse.json({ error: "Could not send your request right now. Please try again in a minute." }, { status: 500 });
  }
}

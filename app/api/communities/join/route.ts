// /api/communities/join: a signed-in member asks to join one or more communities.
//
//   GET  ?slug=…  → { joined: boolean }   has this member already asked to join it?
//   GET  ?mine=1  → { joins, whatsapp }   everything they sent, and the way in
//   POST { communities: slug[], name, region, phone, extra, declarations }
//                 → { ok, again, whatsapp }
//
// `whatsapp` is the house's one WhatsApp community ("" until it is saved),
// given only to members who have sent the form.
//
// The answers go to the "Join requests" spreadsheet through the communities'
// Apps Script web app (scripts/community-sheets.gs, URL in COMMUNITY_SHEET_URL):
// one row in "All requests" and one in each chosen community's own tab. A
// copy is kept in Supabase community_joins, one row per community and member,
// so asking twice updates the same request there.
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { ApiError, requireUser } from "@/lib/portal/apiAuth";
import { communityBySlug } from "@/lib/communities/communities";
import { whatsappCommunity } from "@/lib/communities/whatsappCommunity";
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
      const { data } = await supabaseAdmin().from("community_joins").select("slug, created_at, updated_at, form").eq("user_id", user.uid);
      const joins = (data ?? []).map((j) => ({
        slug: j.slug as string,
        createdAt: j.created_at ? new Date(j.created_at).toISOString() : "",
        updatedAt: j.updated_at ? new Date(j.updated_at).toISOString() : "",
        form: j.form ?? null,
      }));
      joins.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      return NextResponse.json({ joins, whatsapp: joins.length ? await whatsappLink() : "" });
    }
    const slug = params.get("slug") || "";
    if (!communityBySlug(slug)) throw new ApiError(400, "Unknown community.");
    const { count } = await supabaseAdmin()
      .from("community_joins")
      .select("slug", { count: "exact", head: true })
      .eq("slug", slug)
      .eq("user_id", user.uid);
    return NextResponse.json({ joined: (count ?? 0) > 0 });
  } catch (e) {
    if (e instanceof ApiError) return e.response;
    return NextResponse.json({ joined: false });
  }
}

/** The link, or "" if it cannot be read: a saved request is never shown as failed over it. */
const whatsappLink = () =>
  whatsappCommunity().catch((e: unknown) => {
    console.error("[communities/join] whatsapp link", e);
    return "";
  });

/**
 * An answer as plain text for the sheet. Google Sheets runs a cell that starts
 * with = + - or @ as a formula, and members type these answers; a leading
 * apostrophe (which the sheet hides) keeps it as text.
 */
const asText = (v: string) => (/^[=+\-@\t\r]/.test(v) ? `'${v}` : v);

/** Sends one row to the sheet. Throws when the sheet could not take it. */
async function appendToSheet(tabs: string[], row: Record<string, string>) {
  const url = process.env.COMMUNITY_SHEET_URL;
  if (!url) throw new Error("COMMUNITY_SHEET_URL is not set");
  const res = await fetch(url, {
    method: "POST",
    // text/plain keeps Apps Script from needing a CORS preflight; it reads the body as JSON
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ secret: process.env.COMMUNITY_SHEET_SECRET || "", tabs, columns: SHEET_COLUMNS, row: Object.fromEntries(Object.entries(row).map(([k, v]) => [k, asText(v)])) }),
    redirect: "follow",
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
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
    const db = supabaseAdmin();
    const { data: earlier } = await db.from("community_joins").select("slug").eq("user_id", user.uid).in("slug", slugs);
    const before0 = (earlier ?? []).length > 0;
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

    const mark = async (sheet: string) => {
      await db.from("community_joins").update({ sheet }).eq("user_id", user.uid).in("slug", slugs);
    };
    // One row per community; a repeat request updates it (created_at stays).
    const { error: saveError } = await db.from("community_joins").upsert(
      slugs.map((slug) => ({
        slug,
        user_id: user.uid,
        email: user.email,
        answers: row,
        form: { communities: slugs, name: answers.name, region: answers.region, phone: answers.phone, extra },
        sheet: "PENDING",
      })),
      { onConflict: "slug,user_id" }
    );
    if (saveError) throw saveError;

    // The request is already saved; a sheet hiccup is logged and marked, not shown as a failure.
    try {
      await appendToSheet(communities.map((c) => c.name), row);
      await mark("SENT");
    } catch (err) {
      console.error("[communities/join] sheet", err);
      await mark("FAILED");
    }

    return NextResponse.json({ ok: true, again: before0, whatsapp: await whatsappLink() });
  } catch (e) {
    if (e instanceof ApiError) return e.response;
    console.error("[communities/join]", e);
    return NextResponse.json({ error: "Could not send your request right now. Please try again in a minute." }, { status: 500 });
  }
}

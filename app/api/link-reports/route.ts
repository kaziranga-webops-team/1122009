import { NextRequest, NextResponse } from "next/server";
import { adminDb } from "@/lib/portal/firebase/admin";

/**
 * "This link is out of date": anyone can report one from the Study zone or
 * the IITM corner, signed in or not. The report is kept in `linkReports` and
 * the super admins get a notification in the portal pointing at the editor
 * where the link can be fixed.
 */

const PAGES: Record<string, { label: string; editor: string }> = {
  iitm: { label: "IITM corner", editor: "/admin/content/iitm_links" },
  study: { label: "Study zone", editor: "/admin/content/study_links" },
};

// A light guard against floods: a handful of reports per address per 10 minutes.
const recent = new Map<string, number[]>();
function tooMany(ip: string): boolean {
  const now = Date.now();
  const list = (recent.get(ip) ?? []).filter((t) => now - t < 10 * 60 * 1000);
  list.push(now);
  recent.set(ip, list);
  return list.length > 5;
}

const clip = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n);
const isUrl = (v: string) => /^https?:\/\/[^\s]+$/i.test(v);

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (tooMany(ip)) return NextResponse.json({ error: "Too many reports for now. Please try again in a few minutes." }, { status: 429 });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Could not read the report." }, { status: 400 });
  }

  const page = PAGES[clip(body.page, 10)];
  const linkTitle = clip(body.linkTitle, 160);
  const linkUrl = clip(body.linkUrl, 600);
  const newUrl = clip(body.newUrl, 600);
  const note = clip(body.note, 600);
  const contact = clip(body.contact, 120);

  if (!page || !linkTitle) return NextResponse.json({ error: "Say which link is out of date." }, { status: 400 });
  if (newUrl && !isUrl(newUrl)) return NextResponse.json({ error: "The new link should start with https://" }, { status: 400 });

  if (!adminDb) {
    // Demo mode or no server credentials: accept quietly so the page still works.
    return NextResponse.json({ ok: true, stored: false });
  }

  const createdAt = new Date().toISOString();
  try {
    await adminDb.collection("linkReports").add({ page: page.label, linkTitle, linkUrl, newUrl, note, contact, status: "OPEN", createdAt });
    await adminDb.collection("notifications").add({
      userId: "SUPER_ADMIN",
      title: "A link was reported as out of date",
      message: `"${linkTitle}" on the ${page.label}.${newUrl ? ` Suggested: ${newUrl}` : ""}${note ? ` Note: ${note}` : ""}`,
      type: "WARNING",
      linkUrl: page.editor,
      read: false,
      createdAt,
    });
    return NextResponse.json({ ok: true, stored: true });
  } catch {
    return NextResponse.json({ error: "Could not send the report right now. Please try again later." }, { status: 503 });
  }
}

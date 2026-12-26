// ─────────────────────────────────────────────────────────────────────────────
// Server only. The communities' Google Sheet "Workspace", which community
// heads use as their admin panel: an About tab (head, links) and one tab of
// events per community. Read through the Apps Script web app in
// scripts/community-sheets.gs (COMMUNITY_SHEET_URL), cached 5 minutes.
// ─────────────────────────────────────────────────────────────────────────────
import type { EventRow } from "@/lib/content/api";
import { communityBySlug } from "@/lib/communities/communities";
import { cleanHttpsUrl, type CommunityPage } from "@/lib/portal/communityPages";

interface Workspace {
  about: Record<string, CommunityPage>;
  events: Record<string, EventRow[]>;
}

const EMPTY: Workspace = { about: {}, events: {} };

/** The last answer this server had, used while the sheet is slow or down. */
let lastRead: Workspace | null = null;

type SheetEvent = Record<string, string>;

export async function getWorkspace(): Promise<Workspace> {
  const url = process.env.COMMUNITY_SHEET_URL;
  if (!url) return EMPTY;
  try {
    const res = await fetch(url, { next: { revalidate: 300 }, signal: AbortSignal.timeout(12_000) });
    const data = (await res.json()) as { ok?: boolean; about?: Record<string, Record<string, string>>; events?: Record<string, SheetEvent[]> };
    if (!data?.ok) throw new Error(`the sheet answered HTTP ${res.status} without its data`);

    const about: Workspace["about"] = {};
    for (const [slug, a] of Object.entries(data.about ?? {})) {
      if (!communityBySlug(slug)) continue;
      // links must be https; anything else is left out rather than linked
      about[slug] = {
        headName: (a.headName || "").slice(0, 60) || undefined,
        headAbout: (a.headAbout || "").slice(0, 240) || undefined,
        headPhoto: cleanHttpsUrl(a.headPhoto) || undefined,
        headLink: cleanHttpsUrl(a.headLink) || undefined,
        joinUrl: cleanHttpsUrl(a.joinUrl) || undefined,
        instagramUrl: cleanHttpsUrl(a.instagramUrl) || undefined,
      };
    }

    const events: Workspace["events"] = {};
    for (const [slug, rows] of Object.entries(data.events ?? {})) {
      const c = communityBySlug(slug);
      if (!c) continue;
      // The heads' friendly column names → the event feed's row shape, so
      // lib/events/events.ts treats these exactly like the main events sheet.
      events[slug] = rows.map((r) => ({
        Title: r["Title"] || "",
        Category: c.name,
        status: "upcoming", // decided by the date in mapRowToEvent
        Date: r["Date & time"] || "",
        Starts_at: r["Date & time"] || "",
        description: r["Description"] || "",
        Speaker: r["Speaker"] || "",
        Image_url: r["Poster link"] || "",
        youtube_url: r["YouTube link"] || "",
        meet_link: r["Meet link"] || "",
        winner: r["Winner"] || "",
        runnerUp1: r["1st runner-up"] || "",
        runnerUp2: r["2nd runner-up"] || "",
        honourableMentions: r["Honourable mentions"] || "",
      }));
    }
    lastRead = { about, events };
    return lastRead;
  } catch (e) {
    console.error("[communitySheet]", e);
    return lastRead ?? EMPTY;
  }
}

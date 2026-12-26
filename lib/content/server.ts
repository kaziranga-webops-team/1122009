// ─────────────────────────────────────────────────────────────────────────────
// Server-only content layer. Runs inside Next.js route handlers (app/api/*).
//
// Reads the public content from Supabase Postgres. The first five getters keep
// the row shapes the site's pages were written against (they began life as
// Google Sheet columns), so the pages downstream never had to change.
// With Supabase unconfigured every getter returns an empty list: the site
// renders empty sections rather than crashing.
//
// Reads go over PostgREST with plain fetch rather than @supabase/supabase-js:
// nothing here needs realtime, storage or auth, and fetch gets Next's own
// revalidate cache for free.
// ─────────────────────────────────────────────────────────────────────────────
import type {
  EpisodeRow,
  EventRow,
  GalleryRow,
  MeetupRow,
  CouncilRow,
} from "@/lib/content/api";
import { youtubeId, youtubeThumb } from "@/lib/media/youtube";
import { serverApiHeaders, supabaseSecretKey } from "@/lib/supabase/env";
import { directLink } from "@/lib/content/directLinks";
import { splitNames, type Win } from "@/lib/achievers/achievers";

const SUPABASE_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/+$/, "");
const SERVICE_KEY = supabaseSecretKey();

/** Mirrors the route handlers' own `export const revalidate = 300`. */
const REVALIDATE_SECONDS = 300;

/** Whether Supabase is configured; without it every getter returns []. */
const usingSupabase = Boolean(SUPABASE_URL && SERVICE_KEY);

/** Long enough for a slow day, short enough that a stuck database never holds a page. */
const READ_TIMEOUT_MS = 8000;

async function pg<T>(table: string, query = ""): Promise<T[]> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${query}`, {
    headers: serverApiHeaders(SERVICE_KEY),
    signal: AbortSignal.timeout(READ_TIMEOUT_MS),
    // Tagged per table so an admin edit can drop just that table's cache
    // (see revalidateTag in the content API) instead of waiting out the
    // five minutes or clearing everything.
    next: { revalidate: REVALIDATE_SECONDS, tags: [`content:${table}`] },
  });
  if (!res.ok) {
    throw new Error(`Supabase read failed for ${table} (HTTP ${res.status}): ${await res.text()}`);
  }
  return res.json() as Promise<T[]>;
}

const str = (v: unknown) => (v == null ? "" : String(v));

// ─── Row shapes as stored in Postgres ────────────────────────────────

interface DbEvent {
  id: string;
  source: string;
  title: string;
  category: string;
  status: string;
  date_text: string;
  starts_at: string | null;
  description: string;
  speaker: string;
  image_url: string;
  youtube_url: string;
  meet_link: string;
  winner: string;
  runner_up_1: string;
  runner_up_2: string;
  honourable_mentions: string;
  sort_order: number;
}

// ─── Public API ───────────────────────────────────────────────────────

/** "09/08/2026" for an instant, in Indian time. */
function dayMonthYear(iso: string): string {
  const t = new Date(iso);
  if (Number.isNaN(t.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", day: "2-digit", month: "2-digit", year: "numeric" }).format(t);
}

export async function getEpisodes(): Promise<EpisodeRow[]> {
  if (!usingSupabase) return [];
  const rows = await pg<Record<string, unknown>>("episodes", "select=*&order=sort_order.asc");
  return rows.map((r) => ({
    "Episode No.": str(r.episode_no),
    Title: str(r.title),
    Date: str(r.date_text),
    Host: str(r.host),
    Image_url: str(r.image_url),
    Instagram_url: str(r.instagram_url),
  }));
}

export async function getGallery(): Promise<GalleryRow[]> {
  if (!usingSupabase) return [];
  const rows = await pg<Record<string, unknown>>("gallery_items", "select=*&order=sort_order.asc");
  return rows.map((r) => ({
    Student: str(r.student),
    Category: str(r.category),
    Image_url: str(r.image_url),
    // The consumers compare String(Approved).toUpperCase() === "TRUE".
    Timestamp: str(r.timestamp_raw),
    Approved: r.approved ? "TRUE" : "FALSE",
  }));
}

export async function getMeetups(): Promise<MeetupRow[]> {
  if (!usingSupabase) return [];
  const rows = await pg<Record<string, unknown>>("meetups", "select=*&order=sort_order.asc");
  return rows.map((r) => ({
    // The date picked in the portal, written the way every meetup page reads
    // it (day/month/year, Indian time). The typed text is only a fallback.
    Date: r.starts_at ? dayMonthYear(String(r.starts_at)) : str(r.date_text),
    Venue: str(r.venue),
    Region: str(r.region),
    "Instagram Post": str(r.instagram_post),
    "Host's ID": str(r.host_id),
    Poster: str(r.poster),
    City: str(r.city),
    District: str(r.district),
    State: str(r.state),
    // Null coordinates stay empty rather than becoming "0": lib/meetups/meetups.ts
    // drops a meetup with no usable pair, and 0,0 is a point in the Atlantic.
    Lat: r.lat == null ? "" : str(r.lat),
    Lon: r.lon == null ? "" : str(r.lon),
  }));
}

export async function getCouncil(): Promise<CouncilRow[]> {
  if (!usingSupabase) return [];
  const rows = await pg<Record<string, unknown>>("council_members", "select=*&order=sort_order.asc");
  return rows.map((r) => ({
    Name: str(r.name),
    Role: str(r.role),
    "Council Type": str(r.council_type),
    Tagline: str(r.tagline),
    Phone: str(r.phone),
    Email: str(r.email),
    "Image URL": str(r.image_url),
    Color: str(r.color),
    // Rows from before tenures existed have none; lib/council/council.ts reads that as 2025-26.
    Tenure: str(r.tenure),
  }));
}

/**
 * Events from all three source tabs.
 *
 * The Aarohan tab is a results table with no description of its own, so the
 * sheet layer used to synthesise one from the placings. That is kept here
 * verbatim — the events page renders exactly what it rendered before.
 */
/** Video id → the best thumbnail YouTube has for it, found once per server instance. */
const thumbCache = new Map<string, Promise<string>>();

/**
 * The picture for a session with a YouTube link but no cover image: the
 * video's own thumbnail. The large one (1280×720) when YouTube has it, which
 * is most videos; otherwise the standard one, which every video has.
 */
function youtubeCover(url: string): Promise<string> {
  const id = youtubeId(url);
  if (!id) return Promise.resolve("");
  let found = thumbCache.get(id);
  if (!found) {
    found = fetch(youtubeThumb(id, "maxres"), { method: "HEAD", next: { revalidate: 86400 }, signal: AbortSignal.timeout(4000) })
      .then((res) => (res.ok ? youtubeThumb(id, "maxres") : youtubeThumb(id, "hq")))
      .catch(() => youtubeThumb(id, "hq"));
    thumbCache.set(id, found);
  }
  return found;
}

export async function getEvents(): Promise<EventRow[]> {
  if (!usingSupabase) return [];
  const rows = await pg<DbEvent>("events", "select=*&order=source.asc,sort_order.asc");

  // No cover image but a YouTube link: the session shows the video's thumbnail.
  const covers = await Promise.all(
    rows.map((r) => (str(r.image_url) ? Promise.resolve(str(r.image_url)) : youtubeCover(str(r.youtube_url))))
  );

  return rows.map((r, i): EventRow => {
    let description = str(r.description);

    if (r.source === "aarohan" && !description) {
      const placings: string[] = [];
      if (r.winner?.trim()) placings.push(`🏆 Winner: ${r.winner.trim()}`);
      if (r.runner_up_1?.trim()) placings.push(`🥈 1st Runner-up: ${r.runner_up_1.trim()}`);
      if (r.runner_up_2?.trim()) placings.push(`🥉 2nd Runner-up: ${r.runner_up_2.trim()}`);
      if (r.honourable_mentions?.trim()) {
        placings.push(`🎖️ Honourable Mentions: ${r.honourable_mentions.trim()}`);
      }
      description = placings.join("\n");
    }

    return {
      Title: str(r.title),
      Category: str(r.category),
      status: str(r.status),
      Date: str(r.date_text),
      Starts_at: str(r.starts_at),
      description,
      Speaker: str(r.speaker),
      Image_url: covers[i],
      youtube_url: str(r.youtube_url),
      meet_link: str(r.meet_link),
      // The order set by dragging rows in the portal editor.
      sort_order: Number(r.sort_order) || 0,
      winner: r.winner?.trim() || undefined,
      runnerUp1: r.runner_up_1?.trim() || undefined,
      runnerUp2: r.runner_up_2?.trim() || undefined,
      honourableMentions: r.honourable_mentions?.trim() || undefined,
    };
  });
}

// ─── Study zone and site settings ─────────────────────────────────────

export interface StudyLinkRow {
  Degree: string;
  "Student Handbook": string;
  "Grading Doc": string;
}

export interface RevisionSessionRow {
  Subject: string;
  Held_at: string;
  Degree: string;
  Level: string;
  Exam_type: string;
  URL: string;
}

export async function getStudyLinks(): Promise<StudyLinkRow[]> {
  if (!usingSupabase) return [];
  const rows = await pg<Record<string, unknown>>("study_links", "select=*&order=sort_order.asc");
  // Short links are swapped for where they lead, so a tap opens the document at once.
  return Promise.all(
    rows.map(async (r) => ({
      Degree: str(r.degree),
      "Student Handbook": await directLink(str(r.handbook_url)),
      "Grading Doc": await directLink(str(r.grading_url)),
    }))
  );
}

export interface StudyResourceRow {
  title: string;
  url: string;
  level: string;
  subject: string;
  kind: string;
  author: string;
  tags: string;
}

export async function getStudyResources(): Promise<StudyResourceRow[]> {
  if (!usingSupabase) return [];
  const rows = await pg<Record<string, unknown>>("study_resources", "select=*&order=sort_order.asc");
  // Short links are swapped for where they lead, so a tap opens the document at once.
  const urls = await Promise.all(rows.map((r) => directLink(str(r.url))));
  return rows.map((r, i) => ({
    title: str(r.title),
    url: urls[i],
    level: str(r.level),
    subject: str(r.subject),
    kind: str(r.kind),
    author: str(r.author),
    tags: str(r.tags),
  }));
}

export interface IitmLinkRow {
  group: string;
  title: string;
  description: string;
  url: string;
  key: boolean;
}

export async function getIitmLinks(): Promise<IitmLinkRow[]> {
  if (!usingSupabase) return [];
  const rows = await pg<Record<string, unknown>>("iitm_links", "select=*&order=sort_order.asc");
  return rows.map((r) => ({ group: str(r.group_name), title: str(r.title), description: str(r.description), url: str(r.url), key: Boolean(r.is_key) }));
}

export interface CourseChannelRow {
  level: string;
  subject: string;
  title: string;
  url: string;
  note: string;
}

export async function getCourseChannels(): Promise<CourseChannelRow[]> {
  if (!usingSupabase) return [];
  const rows = await pg<Record<string, unknown>>("course_channels", "select=*&order=sort_order.asc");
  return rows.map((r) => ({ level: str(r.level), subject: str(r.subject), title: str(r.title), url: str(r.url), note: str(r.note) }));
}

export interface AcademicDate {
  title: string;
  kind: string;
  starts_on: string;
  ends_on: string;
  audience: string;
  term: string;
  note: string;
  url: string;
}

/** The academic calendar, earliest first. */
export async function getAcademicDates(): Promise<AcademicDate[]> {
  if (!usingSupabase) return [];
  const rows = await pg<Record<string, unknown>>("academic_dates", "select=title,kind,starts_on,ends_on,audience,term,note,url&order=starts_on.asc,sort_order.asc");
  return rows.map((r) => ({
    title: str(r.title),
    kind: str(r.kind),
    starts_on: str(r.starts_on),
    ends_on: str(r.ends_on),
    audience: str(r.audience),
    term: str(r.term),
    note: str(r.note),
    url: str(r.url),
  }));
}

/** The festival winners, in the order set in the portal. */
export async function getAchievements(): Promise<Win[]> {
  if (!usingSupabase) return [];
  const rows = await pg<Record<string, unknown>>("achievements", "select=id,names,festival,year,event,place,image_url&order=sort_order.asc,created_at.asc");
  return rows.map((r) => ({
    id: str(r.id),
    names: splitNames(str(r.names)),
    festival: str(r.festival),
    year: Number(r.year),
    event: str(r.event),
    place: str(r.place),
    photo: str(r.image_url),
  }));
}

export async function getSiteSections(): Promise<{ section: string; visible: boolean }[]> {
  if (!usingSupabase) return [];
  const rows = await pg<Record<string, unknown>>("site_sections", "select=section,visible");
  return rows.map((r) => ({ section: str(r.section), visible: r.visible !== false }));
}

export async function getSiteImages(): Promise<{ slot: string; url: string; alt: string }[]> {
  if (!usingSupabase) return [];
  const rows = await pg<Record<string, unknown>>("site_images", "select=slot,image_url,alt");
  return rows.map((r) => ({ slot: str(r.slot), url: str(r.image_url), alt: str(r.alt) }));
}

export async function getRevisionSessions(): Promise<RevisionSessionRow[]> {
  if (!usingSupabase) return [];
  const rows = await pg<Record<string, unknown>>("revision_sessions", "select=*&order=sort_order.asc");
  return rows.map((r) => ({
    Subject: str(r.subject),
    Held_at: str(r.held_at),
    Degree: str(r.degree),
    Level: str(r.level),
    Exam_type: str(r.exam_type),
    URL: str(r.url),
  }));
}

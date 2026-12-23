import { toDirectImageUrl, type EventRow } from "@/lib/content/api";
import { isSoon, mapRowToEvent, seriesLabel } from "@/lib/events/events";
import type { HouseEvent } from "@/lib/events/houseEvents";
import { freshYoutubeThumb, youtubeCover } from "@/lib/media/youtube";

export type Kind = "open" | "event" | "session" | "meetup" | "tak" | "results";

/** One thing that happened (or is about to) in the house. */
export interface Item {
  key: string;
  kind: Kind;
  title: string;
  /** When it happens or happened; NaN when the sheet has no usable date. */
  time: number;
  place?: string;
  image: string;
  description?: string;
  href?: string;
  cta?: string;
  internal?: boolean;
  podium?: { place: string; who: string }[];
  mentions?: string;
  /** What series it belongs to: Guest session, Curiosity Hour, Aarohan, or a community. */
  series?: string;
}

/**
 * The sheets write dates as day/month/year, and sometimes month/day/year:
 * take whichever reading is possible, preferring the Indian order.
 */
function parseDate(raw: string | null | undefined): number {
  const s = (raw || "").trim();
  if (!s) return NaN;
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s);
  if (m) {
    const [a, b, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
    const [d, mo] = b > 12 ? [b, a] : [a, b];
    return Date.UTC(y, mo - 1, d);
  }
  return new Date(s).getTime();
}

export const asDate = (t: number) => (Number.isFinite(t) ? new Date(t) : null);

const podiumOf = (w?: string | null, r1?: string | null, r2?: string | null) =>
  [
    { place: "Winner", who: (w || "").trim() },
    { place: "Runner-up", who: (r1 || "").trim() },
    { place: "Second runner-up", who: (r2 || "").trim() },
  ].filter((p) => p.who);

function fromPortal(rows: HouseEvent[], now: number): Item[] {
  return rows.map((e) => {
    const podium = podiumOf(e.winner, e.runnerUp1, e.runnerUp2);
    const open = e.status === "PUBLISHED" && parseDate(e.registrationDeadline) > now;
    return {
      key: `p-${e.id}`,
      kind: podium.length ? "results" : open ? "open" : "event",
      title: e.name,
      time: parseDate(e.startDateTime),
      image: e.coverImageUrl ? toDirectImageUrl(e.coverImageUrl, 800) : "",
      description: e.description || undefined,
      href: e.href,
      cta: open ? "Register" : "Open in the portal",
      internal: true,
      podium,
    };
  });
}

function fromSessions(rows: EventRow[]): Item[] {
  return rows
    .filter((r) => r.Title?.trim())
    .map((r, i) => {
      const podium = podiumOf(r.winner, r.runnerUp1, r.runnerUp2);
      const mapped = mapRowToEvent(r, i);
      // Upcoming by its date (not its stored label): join the call; otherwise watch the recording.
      const soon = mapped ? isSoon(mapped) : /live|upcoming/i.test(r.status || "");
      const meet = r.meet_link?.trim() || undefined;
      const video = r.youtube_url?.trim() || undefined;
      const joining = Boolean(soon && meet);
      const href = joining ? meet : video;
      return {
        series: mapped ? seriesLabel(mapped) : undefined,
        key: `s-${i}`,
        kind: podium.length ? ("results" as const) : ("session" as const),
        title: r.Title.trim(),
        // The real date: the typed Date mixes day/month and month/day.
        time: parseDate(r.Starts_at || r.Date),
        place: r.Speaker?.trim() || undefined,
        image: r.Image_url?.trim() ? freshYoutubeThumb(r.Image_url) ?? toDirectImageUrl(r.Image_url, 800) : youtubeCover(r.youtube_url),
        // A results row's description only repeats the placings.
        description: podium.length ? undefined : r.description?.trim() || undefined,
        href,
        cta: href ? (joining ? "Join the session" : "Watch on YouTube") : undefined,
        podium,
        mentions: r.honourableMentions?.trim() || undefined,
      };
    });
}

/**
 * Everything by date, newest first: an event coming up is the newest thing
 * of all, and anything without a date goes last. One card per title, keeping
 * the copy that has a date when an event appears in both the portal and the
 * website sheet.
 */
function newestFirst(all: Item[]): Item[] {
  const dated = (i: Item) => Number.isFinite(i.time);
  const byTitle = new Map<string, Item>();
  for (const item of all) {
    const key = item.title.trim().toLowerCase();
    const seen = byTitle.get(key);
    if (!seen || (!dated(seen) && dated(item))) byTitle.set(key, item);
  }
  return Array.from(byTitle.values())
    .sort((a, b) => (dated(b) ? b.time : -Infinity) - (dated(a) ? a.time : -Infinity))
    .slice(0, 14);
}

/** The home page's row: the portal's events and the website's sessions together. */
export const latelyInTheHouse = (portal: HouseEvent[], sessions: EventRow[]) => newestFirst([...fromPortal(portal, Date.now()), ...fromSessions(sessions)]);

import { NextResponse } from "next/server";
import { keepLastGood } from "@/lib/content/lastGood";

/**
 * The IITM academic calendar, read from its public Google Calendar feed and
 * served as plain JSON for our own calendar view. Google is only the source:
 * dates and deadlines change there and show up here within half an hour.
 */
const FEED =
  process.env.IITM_CALENDAR_ICS ||
  "https://calendar.google.com/calendar/ical/c_1odtkdev6kslj8js0c2bbb2vio%40group.calendar.google.com/public/basic.ics";

export const revalidate = 1800;

export interface CalendarEvent {
  id: string;
  title: string;
  start: string; // ISO; for all-day events, midnight IST of that day
  end: string | null;
  allDay: boolean;
  location?: string;
  description?: string;
}

const unescape = (v: string) => v.replace(/\\n/gi, "\n").replace(/\\([,;\\])/g, "$1").trim();

/** 20261201 · 20261201T183000Z · 20261201T100000 (with TZID, read as IST). */
function toIso(value: string): { iso: string; allDay: boolean } | null {
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/.exec(value.trim());
  if (!m) return null;
  const [, y, mo, d, h, mi, s, z] = m;
  if (!h) return { iso: `${y}-${mo}-${d}T00:00:00+05:30`, allDay: true };
  return { iso: `${y}-${mo}-${d}T${h}:${mi}:${s}${z ? "Z" : "+05:30"}`, allDay: false };
}

function parse(ics: string): CalendarEvent[] {
  // Unfold continuation lines (RFC 5545: a line starting with a space or tab).
  const lines = ics.replace(/\r\n[ \t]/g, "").replace(/\n[ \t]/g, "").split(/\r?\n/);
  const out: CalendarEvent[] = [];
  let ev: Record<string, string> | null = null;
  for (const line of lines) {
    if (line === "BEGIN:VEVENT") ev = {};
    else if (line === "END:VEVENT" && ev) {
      const start = ev.DTSTART ? toIso(ev.DTSTART) : null;
      if (start && ev.STATUS !== "CANCELLED") {
        const end = ev.DTEND ? toIso(ev.DTEND) : null;
        out.push({
          id: ev.UID || `${start.iso}-${ev.SUMMARY}`,
          title: unescape(ev.SUMMARY || "Untitled"),
          start: start.iso,
          // An all-day DTEND is the day after; keep the last day itself.
          end: end ? (end.allDay ? new Date(new Date(end.iso).getTime() - 86400000).toISOString() : end.iso) : null,
          allDay: start.allDay,
          ...(ev.LOCATION ? { location: unescape(ev.LOCATION) } : {}),
          ...(ev.DESCRIPTION ? { description: unescape(ev.DESCRIPTION).replace(/<[^>]+>/g, "").slice(0, 400) } : {}),
        });
      }
      ev = null;
    } else if (ev) {
      const i = line.indexOf(":");
      if (i > 0) ev[line.slice(0, i).split(";")[0]] = line.slice(i + 1);
    }
  }
  return out.sort((a, b) => a.start.localeCompare(b.start));
}

async function read(): Promise<CalendarEvent[]> {
  const res = await fetch(FEED, { next: { revalidate }, signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`The IITM calendar answered HTTP ${res.status}`);
  const from = Date.now() - 31 * 86400000;
  return parse(await res.text()).filter((e) => new Date(e.end || e.start).getTime() >= from);
}

/** Events from a month ago onwards, oldest first. If Google does not answer, the last good copy stays. */
export async function GET() {
  return NextResponse.json(await keepLastGood(read(), []), { headers: { "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600" } });
}

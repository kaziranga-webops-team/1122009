// ─────────────────────────────────────────────────────────────────────────────
// Festivals: a label on events, never a place of their own.
//
// Members see one Events page. An event may belong to a festival (Margazhi
// 27, Rhino Games…); then its card names the festival, a banner at the top
// of Events gathers it, and `/dashboard/events?festival=<id>` narrows the
// same page to that festival's events. A single event with no festival sits
// in the hidden group NO_FESTIVAL_ID ("Single events"), so every link, lookup
// and registration keeps the same shape; it is never shown as a festival.
// ─────────────────────────────────────────────────────────────────────────────
import type { EventItem } from '@/types/portal';

export const NO_FESTIVAL_ID = 'standalone';

/** True when this group is a real festival, not the "Single events" bucket. */
export const isFestival = (id?: string | null): id is string => Boolean(id) && id !== NO_FESTIVAL_ID;

/** The Events page narrowed to one festival. */
export const festivalHref = (id: string) => `/dashboard/events?festival=${encodeURIComponent(id)}`;

/** Where the Events page was last left (with its festival), for "All events". */
export const EVENTS_LIST_KEY = 'kz:events-list';

export function lastEventsList(): string {
  if (typeof window === 'undefined') return '/dashboard/events';
  const saved = sessionStorage.getItem(EVENTS_LIST_KEY);
  return saved && saved.startsWith('/dashboard/events') ? saved : '/dashboard/events';
}

/** "20–27 Dec", "30 Dec – 3 Jan" or "26 Dec": the span of a festival's events. */
export function festivalSpan(events: EventItem[]): string {
  const times = events
    .flatMap((e) => [e.startDateTime, e.endDateTime])
    .map((t) => (t ? new Date(t).getTime() : NaN))
    .filter((t) => !Number.isNaN(t));
  if (!times.length) return '';
  const a = new Date(Math.min(...times));
  const b = new Date(Math.max(...times));
  const day = (d: Date) => d.toLocaleDateString('en-IN', { day: 'numeric', timeZone: 'Asia/Kolkata' });
  const dm = (d: Date) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' });
  const month = (d: Date) => d.toLocaleDateString('en-IN', { month: 'short', timeZone: 'Asia/Kolkata' });
  if (dm(a) === dm(b)) return dm(a);
  if (month(a) === month(b)) return `${day(a)}–${dm(b)}`;
  return `${dm(a)} – ${dm(b)}`;
}

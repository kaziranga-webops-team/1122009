import type { EventItem, Registration } from '@/types/portal';
import { toDate } from '@/lib/portal/utils/safeDate';

/** The booking ID printed on a ticket: the registration's ID, upper case, no spaces. */
export const bookingNo = (id: string) => id.replace(/[^a-z0-9]/gi, '').slice(0, 12).toUpperCase();

/** Where it happens, as a person would say it. */
export function placeOf(event: EventItem): string {
  if (event.venueType === 'LINK' || /^https?:\/\//i.test(event.venue || '')) {
    try {
      return `Online, ${new URL(event.venue).hostname.replace(/^www\./, '')}`;
    } catch {
      return /^https?:/i.test(event.venue) ? 'Online' : `Online, ${event.venue.split('/')[0]}`;
    }
  }
  return event.venue || 'To be announced';
}

/** Events with no end time count as over this long after they start. */
const DEFAULT_LENGTH_MS = 4 * 3600 * 1000;

/** When an event ends, or null when its dates are missing. */
export function endOf(event: EventItem): number | null {
  const start = toDate(event.startDateTime)?.getTime() ?? null;
  const end = toDate(event.endDateTime)?.getTime() ?? null;
  // An end typed before the start is a slip; trust the start.
  if (end !== null && (start === null || end > start)) return end;
  return start === null ? null : start + DEFAULT_LENGTH_MS;
}

export interface WorkState {
  sent: boolean;
  /** The last moment work may still be sent; null when there is no deadline. */
  due: number | null;
  /** Work can be sent or changed now. */
  open: boolean;
}

/** What this event asks the member to send in (a file, a link), or null when it asks for nothing. */
export function workOf(reg: Registration, event: EventItem, now = Date.now()): WorkState | null {
  const sent = Boolean(reg.submittedAt || reg.submissionContent || Object.keys(reg.submissionAnswers ?? {}).length);
  if (!event.requireSubmission && !sent) return null;
  const dates = [event.submissionDeadline, ...(event.submissionRequirements ?? []).map((r) => r.deadline)]
    .map((d) => toDate(d)?.getTime())
    .filter((t): t is number => t !== undefined);
  const due = dates.length ? Math.max(...dates) : null;
  return { sent, due, open: event.requireSubmission === true && (due === null || due > now) };
}

export interface MyTicket {
  reg: Registration;
  /** Missing when the event was taken down after registering. */
  event?: EventItem;
}

/**
 * Splits a member's registrations into what is still ahead (soonest first; work
 * still to send keeps an event here) and what is finished (latest first).
 */
export function splitTickets(tickets: MyTicket[], now = Date.now()): { ahead: MyTicket[]; finished: MyTicket[] } {
  const ahead: MyTicket[] = [];
  const finished: MyTicket[] = [];
  for (const t of tickets) {
    const end = t.event ? endOf(t.event) : null;
    const work = t.event ? workOf(t.reg, t.event, now) : null;
    const owesWork = Boolean(work && !work.sent && work.due !== null && work.due > now);
    const over = !t.event || t.event.status === 'COMPLETED' || (end !== null && end < now);
    (over && !owesWork ? finished : ahead).push(t);
  }
  const start = (t: MyTicket) => toDate(t.event?.startDateTime ?? t.reg.createdAt)?.getTime();
  ahead.sort((a, b) => (start(a) ?? Infinity) - (start(b) ?? Infinity));
  finished.sort((a, b) => (start(b) ?? 0) - (start(a) ?? 0));
  return { ahead, finished };
}

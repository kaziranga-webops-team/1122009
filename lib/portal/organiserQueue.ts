// ─────────────────────────────────────────────────────────────────────────────
// What needs an organiser now, worked out from the events they run.
//
// Home lists these first for organisers so each common job starts where they
// land: every item links to the exact screen, with the event already chosen,
// instead of sending them through Organise → list → filter → event.
// ─────────────────────────────────────────────────────────────────────────────
import type { EventItem } from '@/types/portal';

const HOUR = 3600000;
const DAY = 24 * HOUR;

export type QueueKind = 'results' | 'closing' | 'draft';

export interface QueueItem {
  kind: QueueKind;
  eventId: string;
  title: string;
  /** One short line under the title: when, and how many registered. */
  meta: string;
  /** What the link does, as a verb. */
  action: string;
  href: string;
}

export interface OrganiserSummary {
  open: number;
  drafts: number;
  signUps: number;
}

const deadlineOf = (e: EventItem) => new Date(e.registrationDeadline || e.registrationEndDateTime || e.startDateTime).getTime();
const endOf = (e: EventItem) => new Date(e.endDateTime || e.startDateTime).getTime();
const signUps = (e: EventItem) => Number(e.currentRegistrationCount) || 0;
const hasResults = (e: EventItem) => Boolean(e.resultsPublishedAt || e.winner);

/** "20 h", "2 days" */
function span(ms: number): string {
  if (ms < HOUR) return 'under an hour';
  if (ms < DAY) return `${Math.round(ms / HOUR)} h`;
  const d = Math.round(ms / DAY);
  return d === 1 ? '1 day' : `${d} days`;
}

const people = (e: EventItem) => (e.googleForm ? 'registers on a Google Form' : `${signUps(e)} registered`);

/**
 * Most urgent first: results that are owed (members are waiting and the
 * leaderboard counts them), then registrations about to close, then drafts.
 * Results are only asked for in the month after an event, so an old event
 * without winners does not nag for ever.
 */
export function organiserQueue(events: EventItem[], now = Date.now()): QueueItem[] {
  const results: QueueItem[] = [];
  const closing: QueueItem[] = [];
  const drafts: QueueItem[] = [];

  for (const e of events) {
    if (e.status === 'DRAFT') {
      drafts.push({
        kind: 'draft',
        eventId: e.id,
        title: e.name,
        meta: 'Draft, members cannot see it yet',
        action: 'Finish and publish',
        href: `/admin/events/${e.id}/edit`,
      });
      continue;
    }
    const ended = endOf(e);
    if (ended < now && now - ended < 30 * DAY && !hasResults(e)) {
      results.push({
        kind: 'results',
        eventId: e.id,
        title: e.name,
        meta: `Ended ${span(now - ended)} ago · ${people(e)}`,
        action: 'Add results',
        href: `/admin/events/${e.id}/results`,
      });
      continue;
    }
    const deadline = deadlineOf(e);
    if (e.status === 'PUBLISHED' && deadline > now && deadline - now <= 3 * DAY) {
      closing.push({
        kind: 'closing',
        eventId: e.id,
        title: e.name,
        meta: `Closes in ${span(deadline - now)} · ${people(e)}`,
        action: 'See registrations',
        href: `/admin/events/${encodeURIComponent(e.id)}`,
      });
    }
  }

  results.sort((a, b) => a.title.localeCompare(b.title));
  return [...results, ...closing, ...drafts];
}

export function organiserSummary(events: EventItem[], now = Date.now()): OrganiserSummary {
  let open = 0;
  let drafts = 0;
  let total = 0;
  for (const e of events) {
    if (e.status === 'DRAFT') drafts++;
    else if (e.status === 'PUBLISHED' && deadlineOf(e) > now) {
      open++;
      total += signUps(e);
    }
  }
  return { open, drafts, signUps: total };
}

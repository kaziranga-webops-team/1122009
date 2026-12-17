import type { EventItem } from '@/types/portal';
import { relTime } from './utils';

/**
 * Where an event stands for this member, in one colour rule (green means go,
 * amber means hurry, red means no, neutral means it is over or not out yet),
 * shared by the tag under the event's name and the postmark on its poster.
 * Each colour is a signal token, so it re-values for dark mode.
 */
export type StatusTone = 'go' | 'hurry' | 'no' | 'quiet';

export interface EventStatusView {
  tone: StatusTone;
  /** The tag under the name: "Registration open", "Closes in 20 hours"… */
  label: string;
  /** The postmark's centre word and its lower rim. */
  stamp: string;
  rim: string;
}

const IST = 'Asia/Kolkata';
const stampDate = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: IST }).toUpperCase() : '';

export const TONE_TEXT: Record<StatusTone, string> = {
  go: 'text-signal-live',
  hurry: 'text-signal-warn',
  no: 'text-signal-danger',
  quiet: 'text-ink-muted',
};
export const TONE_PILL: Record<StatusTone, string> = {
  go: 'bg-signal-live/10 text-signal-live ring-signal-live/25',
  hurry: 'bg-signal-warn/10 text-signal-warn ring-signal-warn/30',
  no: 'bg-signal-danger/10 text-signal-danger ring-signal-danger/25',
  quiet: 'bg-surface-sunken text-ink-muted ring-hairline',
};
/** The postmark's ink: the same signal colours, as CSS colours. */
export const TONE_INK: Record<StatusTone, string> = {
  go: 'rgb(var(--signal-live))',
  hurry: 'rgb(var(--signal-warn))',
  no: 'rgb(var(--signal-danger))',
  quiet: 'rgb(var(--ink-muted))',
};

export function eventStatusView(event: EventItem, isRegistered: boolean): EventStatusView {
  const now = Date.now();
  const deadline = new Date(event.registrationDeadline).getTime();
  const ends = new Date(event.endDateTime || event.startDateTime || 0).getTime();
  const full = event.maximumParticipants != null && (event.currentRegistrationCount || 0) >= event.maximumParticipants;

  if (event.status === 'DRAFT') return { tone: 'quiet', label: 'Draft', stamp: 'DRAFT', rim: 'NOT PUBLISHED' };
  if (event.status === 'COMPLETED' || (ends && ends < now)) return { tone: 'quiet', label: 'Finished', stamp: 'DONE', rim: stampDate(event.endDateTime || event.startDateTime) };
  if (isRegistered) return { tone: 'go', label: 'You’re registered', stamp: 'IN', rim: `SEE YOU ${stampDate(event.startDateTime)}` };
  if (event.status !== 'PUBLISHED' || deadline <= now) return { tone: 'no', label: 'Registration closed', stamp: 'CLOSED', rim: 'REGISTRATION' };
  if (full) return { tone: 'no', label: 'All seats taken', stamp: 'FULL', rim: 'REGISTRATION' };
  if (deadline - now < 48 * 3600 * 1000) {
    const soon = relTime(event.registrationDeadline);
    return { tone: 'hurry', label: soon ? `Closes ${soon}` : 'Closes soon', stamp: 'OPEN', rim: `TILL ${stampDate(event.registrationDeadline)}` };
  }
  return { tone: 'go', label: 'Registration open', stamp: 'OPEN', rim: `TILL ${stampDate(event.registrationDeadline)}` };
}

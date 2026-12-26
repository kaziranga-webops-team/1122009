import type { EventItem, Registration } from '@/types/portal';
import { googleFormLink } from '@/lib/forms/google';

/** "Sports & Fitness" from a string or a list. */
export const categoryText = (c: EventItem['category']) => (Array.isArray(c) ? c.join(' · ') : c || '');

/** How people take part: on their own, or as a team of so many. */
export function formatText(event: EventItem): string {
  if (event.registrationType !== 'TEAM') return 'Individual';
  const lo = event.minimumTeamSize || 1;
  const hi = event.maximumTeamSize || lo;
  return lo === hi ? `Teams of ${hi}` : `Teams of ${lo}–${hi}`;
}

/** "in 20 hours", "in 3 days", "tomorrow": how far off a date is, within a fortnight. */
export function relTime(iso: string | null | undefined): string {
  if (!iso) return '';
  const ms = new Date(iso).getTime() - Date.now();
  if (!Number.isFinite(ms) || ms <= 0 || ms > 14 * 86400000) return '';
  const h = Math.round(ms / 3600000);
  if (h < 1) return 'within the hour';
  if (h < 24) return `in ${h} ${h === 1 ? 'hour' : 'hours'}`;
  const d = Math.round(h / 24);
  return d === 1 ? 'tomorrow' : `in ${d} days`;
}

/**
 * Where an activity stands for this member: can they register, how many
 * seats are left, when it closes, and whether an entry is still owed.
 */
export function getActivityStatus(event: EventItem, isRegistered: boolean, myRegistration: Registration | null) {
  const isDeadlinePassed = new Date() > new Date(event.registrationDeadline);
  // Registering happens on this Google Form, when the event has one. Checked
  // again here, so a saved link can only ever lead to a Google Form; seats are
  // that form's to count.
  const googleForm = googleFormLink(event.googleForm);
  const seatsLeft = event.maximumParticipants && !googleForm ? Math.max(0, event.maximumParticipants - (event.currentRegistrationCount || 0)) : null;
  const isFull = seatsLeft === 0;
  const canRegister = event.status === 'PUBLISHED' && !isDeadlinePassed && !isFull && !isRegistered;
  const seatsPct = event.maximumParticipants && !googleForm
    ? Math.min(100, ((event.currentRegistrationCount || 0) / event.maximumParticipants) * 100)
    : null;
  const closesSoon = !isDeadlinePassed && new Date(event.registrationDeadline).getTime() - Date.now() < 48 * 3600 * 1000;

  const venueHref =
    event.venueType !== 'TEXT' && event.venue
      ? event.venue.startsWith('http')
        ? event.venue
        : `https://${event.venue}`
      : null;

  const submissionTimings = Array.isArray(event.submissionTiming)
    ? event.submissionTiming
    : event.submissionTiming
      ? [event.submissionTiming]
      : [];
  const afterRegRequirements = (event.submissionRequirements || []).filter((r) => r.timing === 'AFTER_REGISTRATION');
  const category = categoryText(event.category);

  const closedReason = isFull ? 'Every seat is taken' : isDeadlinePassed ? 'Registration has closed' : 'Registration is not open';

  const startsIn = relTime(event.startDateTime);
  const closesIn = relTime(event.registrationDeadline);
  const needsEntry = isRegistered && !!event.requireSubmission && !myRegistration?.submittedAt;
  const entryDue = afterRegRequirements[0]?.deadline || event.submissionDeadline;

  return {
    googleForm,
    isDeadlinePassed,
    seatsLeft,
    isFull,
    canRegister,
    seatsPct,
    closesSoon,
    venueHref,
    submissionTimings,
    afterRegRequirements,
    category,
    closedReason,
    startsIn,
    closesIn,
    needsEntry,
    entryDue,
  };
}

export type ActivityStatus = ReturnType<typeof getActivityStatus>;

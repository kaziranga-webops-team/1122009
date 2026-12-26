'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { ArrowLeft, CalendarDays, Edit, ExternalLink, MapPin, Megaphone, Trophy, UsersRound } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { canAnnounce } from '@/lib/portal/announcements';
import { canOrganiseEvents } from '@/lib/portal/permissions';
import { communityBySlug } from '@/lib/communities/communities';
import { DEFAULT_MAIN_EVENT_ID } from '@/lib/portal/tenure';
import { EventStatusBadge } from '@/components/portal/events/EventStatusBadge';
import { RegistrationTable } from '@/components/portal/admin/registration-table/RegistrationTable';
import { EmptyState } from '@/components/portal/ui/EmptyState';
import { RowSkeleton } from '@/components/portal/ui/Skeleton';
import { cn } from '@/lib/core/utils';
import { googleFormLink } from '@/lib/forms/google';
import { useEventHub } from './useEventHub';
import { formatDateWith } from '@/lib/portal/utils/safeDate';

const dateFmt = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

/** "in 20 h", "in 3 days", "2 days ago" */
function relative(iso: string | undefined, now = Date.now()): string {
  if (!iso) return '–';
  const ms = new Date(iso).getTime() - now;
  if (!Number.isFinite(ms)) return '–';
  const abs = Math.abs(ms);
  const unit = abs < 86400000 ? `${Math.max(1, Math.round(abs / 3600000))} h` : `${Math.round(abs / 86400000)} day${Math.round(abs / 86400000) === 1 ? '' : 's'}`;
  return ms >= 0 ? `in ${unit}` : `${unit} ago`;
}

const ACTION =
  'inline-flex h-11 items-center gap-2 rounded-[8px] border border-hairline bg-surface-raised px-4 text-[0.875rem] font-semibold text-ink transition-colors hover:border-hairline-strong hover:bg-surface-sunken';

/**
 * One event, everything about it on one page (after Luma's "Manage event"):
 * where and when, the numbers, the jobs (edit, results, announce, view), and
 * the sign-up list with its export. The events list, Home's "Needs you" and
 * links in notifications all land here, so nobody re-finds an event in a filter.
 */
export const EventHub: React.FC<{ eventId: string }> = ({ eventId }) => {
  const { user } = useAuth();
  const { event, registrations, loading } = useEventHub(eventId, user);

  const counts = useMemo(() => {
    let confirmed = 0;
    let waitlisted = 0;
    for (const r of registrations) {
      if (r.status === 'CONFIRMED') confirmed++;
      else if (r.status === 'WAITLISTED') waitlisted++;
    }
    return { confirmed, waitlisted };
  }, [registrations]);

  if (!user || !canOrganiseEvents(user.role)) return null;

  const back = (
    <Link href="/admin/events" className="inline-flex h-11 items-center gap-1.5 text-[0.875rem] font-semibold text-ink-muted hover:text-ink">
      <ArrowLeft className="h-4 w-4" aria-hidden /> All events
    </Link>
  );

  if (loading && !event) {
    return (
      <div className="space-y-4">
        {back}
        <RowSkeleton />
        <RowSkeleton />
      </div>
    );
  }
  if (!event) {
    return (
      <div className="space-y-4">
        {back}
        <EmptyState title="Event not found" description="It may have been removed, or it belongs to a community you don't run." />
      </div>
    );
  }

  const publicHref = `/dashboard/events/${event.mainEventId || DEFAULT_MAIN_EVENT_ID}/subevents/${event.slug || event.id}`;
  const deadline = event.registrationDeadline || event.registrationEndDateTime || event.startDateTime;
  const ended = new Date(event.endDateTime || event.startDateTime).getTime() < Date.now();
  const hasResults = Boolean(event.resultsPublishedAt || event.winner);
  const community = event.communitySlug ? communityBySlug(event.communitySlug)?.name : undefined;
  const capacity = event.maximumParticipants;
  // Its answers are in Google, so there is no count or waitlist to show here.
  const googleForm = googleFormLink(event.googleForm);

  const stats = [
    ...(googleForm && !registrations.length
      ? []
      : [
          { label: googleForm ? 'Registered here' : 'Registered', value: capacity ? `${counts.confirmed} / ${capacity}` : String(counts.confirmed) },
          { label: 'Waitlist', value: String(counts.waitlisted) },
        ]),
    { label: new Date(deadline).getTime() > Date.now() ? 'Registration closes' : 'Registration closed', value: relative(deadline) },
    { label: ended ? 'Ended' : 'Starts', value: relative(ended ? event.endDateTime : event.startDateTime) },
  ];

  return (
    <div className="space-y-7">
      <div className="space-y-3">
        {back}
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="min-w-0 font-display text-title-lg font-extrabold text-ink">{event.name}</h1>
          <EventStatusBadge status={event.status} registrationDeadline={event.registrationDeadline} />
        </div>
        <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-[0.875rem] text-ink-muted">
          <li className="inline-flex items-center gap-1.5">
            <CalendarDays className="h-4 w-4 text-ink-faint" aria-hidden />
            <span className="nums">{formatDateWith(dateFmt, event.startDateTime, 'Date not set')}</span>
          </li>
          {event.venue && (
            <li className="inline-flex min-w-0 items-center gap-1.5">
              <MapPin className="h-4 w-4 shrink-0 text-ink-faint" aria-hidden />
              <span className="truncate">{event.venue}</span>
            </li>
          )}
          {community && (
            <li className="inline-flex items-center gap-1.5">
              <UsersRound className="h-4 w-4 text-ink-faint" aria-hidden />
              {community}
            </li>
          )}
        </ul>
      </div>

      {/* The jobs for this event. Results lead once it has ended and has none. */}
      <div className="flex flex-wrap gap-2">
        {ended && !hasResults && (
          <Link href={`/admin/events/${event.id}/results`} className={cn(ACTION, 'border-transparent bg-brand text-brand-contrast hover:bg-brand/90 hover:border-transparent')}>
            <Trophy className="h-4 w-4" aria-hidden /> Add results
          </Link>
        )}
        <Link href={`/admin/events/${event.id}/edit`} className={ACTION}>
          <Edit className="h-4 w-4" aria-hidden /> {event.status === 'DRAFT' ? 'Finish and publish' : 'Edit'}
        </Link>
        {(!ended || hasResults) && (
          <Link href={`/admin/events/${event.id}/results`} className={ACTION}>
            <Trophy className="h-4 w-4" aria-hidden /> {hasResults ? 'Results' : 'Add results'}
          </Link>
        )}
        {canAnnounce(user) && (
          <Link href="/admin/announcements" className={ACTION}>
            <Megaphone className="h-4 w-4" aria-hidden /> Post announcement
          </Link>
        )}
        <Link href={publicHref} target="_blank" rel="noopener noreferrer" className={ACTION}>
          <ExternalLink className="h-4 w-4" aria-hidden /> View page
        </Link>
      </div>

      <dl className={cn('grid grid-cols-2 overflow-hidden rounded-[16px] border border-hairline bg-surface-raised', stats.length > 2 && 'lg:grid-cols-4')}>
        {stats.map((s, i) => (
          <div key={s.label} className={cn('p-4', i % 2 === 1 && 'border-l border-hairline', i >= 2 && 'border-t border-hairline lg:border-t-0', i === 2 && 'lg:border-l')}>
            <dt className="text-[0.8125rem] text-ink-muted">{s.label}</dt>
            <dd className="mt-1 font-display text-[1.375rem] font-extrabold text-ink nums">{s.value}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="registrations" className="space-y-4">
        <h2 id="registrations" className="font-display text-[1.25rem] font-bold text-ink">
          Registrations
        </h2>
        {googleForm && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-hairline bg-surface-raised p-4">
            <p className="text-[0.9375rem] text-ink">People register on your Google Form. See the answers in Google Forms.</p>
            <a href={googleForm} target="_blank" rel="noopener noreferrer" className={ACTION}>
              <ExternalLink className="h-4 w-4" aria-hidden /> Open the form
            </a>
          </div>
        )}
        {googleForm && registrations.length === 0 ? null : registrations.length === 0 ? (
          <EmptyState title="No registrations yet" description={event.status === 'DRAFT' ? 'Publish the event to open registration.' : 'People who register show up here, ready to export.'} />
        ) : (
          <RegistrationTable registrations={registrations} events={[event]} mainEvents={[]} />
        )}
      </section>
    </div>
  );
};

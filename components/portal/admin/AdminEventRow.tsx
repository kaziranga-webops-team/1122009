'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronRight, Trash2, Users } from 'lucide-react';
import { EventItem } from '@/types/portal';
import { EventStatusBadge } from '@/components/portal/events/EventStatusBadge';
import { EVENT_STATUSES, eventStatusLabel } from '@/lib/portal/eventStatus';
import { formatDateWith } from '@/lib/portal/utils/safeDate';

interface AdminEventRowProps {
  event: EventItem;
  onStatusChange: (eventId: string, status: string) => void;
  /** Omitted for roles that may not delete events. */
  onDelete?: (eventId: string) => void;
  /** The organising community, when the event belongs to one. */
  communityName?: string;
}

const dateFmt = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' });

/**
 * One event in the organiser's list: what it is, where it stands, how many
 * signed up, and one way in. Editing, results, the registration list and export
 * all live on the event's own page, so the row carries a single job (open)
 * plus the status, which organisers change often.
 *
 * Radii: row 12px; it sits in no padded parent, so nothing nests.
 */
export const AdminEventRow: React.FC<AdminEventRowProps> = ({ event, onStatusChange, onDelete, communityName }) => {
  const href = `/admin/events/${event.id}`;
  const signUps = Number(event.currentRegistrationCount) || 0;
  const meta = [
    // An event with no readable date simply shows none (filtered out below).
    formatDateWith(dateFmt, event.startDateTime),
    communityName,
    event.googleForm
      ? `Registers on a Google Form${signUps ? `, ${signUps} here` : ''}`
      : `${signUps} registered${event.maximumParticipants ? ` of ${event.maximumParticipants}` : ''}`,
  ].filter(Boolean);

  return (
    <div className="group relative flex flex-col gap-3 rounded-[12px] border border-hairline bg-surface-raised p-3 transition-colors hover:border-hairline-strong sm:flex-row sm:items-center sm:gap-4 sm:p-4">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="min-w-0 text-[0.9375rem] font-semibold text-ink">
            {/* The whole title is the way in; the row's link stretches over it. */}
            <Link href={href} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
              {event.name}
            </Link>
          </h3>
          <EventStatusBadge status={event.status} registrationDeadline={event.registrationDeadline} />
        </div>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[0.8125rem] text-ink-muted nums">
          {meta.map((m, i) => (
            <React.Fragment key={i}>
              {i > 0 && <span aria-hidden>·</span>}
              <span className="inline-flex items-center gap-1">
                {i === meta.length - 1 && <Users className="h-3.5 w-3.5 text-ink-faint" aria-hidden />}
                {m}
              </span>
            </React.Fragment>
          ))}
        </p>
      </div>

      {/* Above the stretched link, so they stay usable. */}
      <div className="relative z-10 flex items-center gap-2">
        <label className="sr-only" htmlFor={`status-${event.id}`}>
          Status for {event.name}
        </label>
        <select
          id={`status-${event.id}`}
          value={event.status}
          onChange={(e) => onStatusChange(event.id, e.target.value)}
          className="ed-select ed-field-sm h-11 min-w-0 flex-1 sm:w-48 sm:flex-none"
        >
          {EVENT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {eventStatusLabel(s)}
            </option>
          ))}
        </select>
        {onDelete && (
          <button
            type="button"
            onClick={() => onDelete(event.id)}
            aria-label={`Delete ${event.name}`}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-[8px] text-signal-danger transition-colors hover:bg-signal-danger/10"
          >
            <Trash2 className="h-4 w-4" aria-hidden />
          </button>
        )}
        <ChevronRight className="hidden h-5 w-5 shrink-0 text-ink-faint group-hover:text-ink sm:block" aria-hidden />
      </div>
    </div>
  );
};

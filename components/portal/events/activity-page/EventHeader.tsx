'use client';

import React from 'react';
import Link from 'next/link';
import type { EventItem } from '@/types/portal';
import { festivalHref } from '@/lib/portal/festivals';
import { organisersOf } from '@/lib/portal/organisers';
import { CalendarDays, Clock, MapPin, Sparkles, Users, type LucideIcon } from 'lucide-react';
import { formatText, relTime } from './utils';
import { TONE_PILL, type EventStatusView } from './eventStatus';

const IST = 'Asia/Kolkata';
const day = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: IST }) : '';
const clock = (iso?: string | null) =>
  iso ? new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: IST }) : '';

/** One fact: a small red icon, what it is, and a quieter line under it. */
function Fact({ icon: Icon, children, sub }: { icon: LucideIcon; children: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <li className="flex min-w-0 items-start gap-3 py-3">
      <Icon className="mt-0.5 h-[1.1rem] w-[1.1rem] shrink-0 text-event-accent" aria-hidden />
      <span className="min-w-0">
        <span className="block text-[0.98rem] font-semibold leading-snug text-ink">{children}</span>
        {sub && <span className="block text-[0.85rem] leading-snug text-ink-muted">{sub}</span>}
      </span>
    </li>
  );
}

/**
 * The top of an event's page: its name printed slightly off-register (the
 * main website's chapter titles), what kind it is and where it stands, its
 * festival, then (on a laptop) registration in the spotlight, then the facts
 * a member checks: when, where, how you take part, when registration
 * closes, and who made it.
 */
export function EventHeader({
  event,
  festival,
  category,
  venueHref,
  spotlight,
  statusView,
}: {
  event: EventItem;
  festival?: { id: string; name: string } | null;
  category: string;
  venueHref: string | null;
  /** Shown between the name and the facts: registration, in the spotlight (laptop). */
  spotlight?: React.ReactNode;
  /** Where it stands: the calm tag under the name (green go, amber hurry, red no). */
  statusView: EventStatusView;
}) {
  const startsIn = relTime(event.startDateTime);
  const closesIn = relTime(event.registrationDeadline);
  const deadlinePassed = new Date() > new Date(event.registrationDeadline);
  const by = organisersOf(event)
    .map((c) => c.name)
    .join(' · ');

  return (
    <header className="space-y-5">
      <div className="space-y-3">
        <h1 className="kz-serif text-[clamp(2rem,4.2vw,3.3rem)] leading-[1.04] text-ink [overflow-wrap:anywhere]">{event.name}</h1>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[0.78rem] font-semibold leading-none ring-1 ${TONE_PILL[statusView.tone]}`}>
            {statusView.label}
          </span>
          {category && (
            <span className="rounded-full bg-surface-sunken px-2.5 py-1 text-[0.78rem] font-semibold text-ink-muted ring-1 ring-hairline">
              {category}
            </span>
          )}
          {festival && (
            <Link
              href={festivalHref(festival.id)}
              className="kz-focus rounded-full bg-surface-sunken px-2.5 py-1 text-[0.78rem] font-semibold text-ink-muted ring-1 ring-hairline transition-colors hover:text-ink hover:ring-hairline-strong"
            >
              Part of {festival.name} · see all
            </Link>
          )}
        </div>
      </div>

      {spotlight}

      <ul className="grid grid-cols-1 divide-y divide-hairline border-y border-hairline sm:grid-cols-2 sm:gap-x-8 sm:divide-y-0" aria-label="Event details">
        <Fact icon={CalendarDays} sub={[clock(event.startDateTime), startsIn].filter(Boolean).join(', ')}>
          {day(event.startDateTime) || 'Date to be announced'}
        </Fact>
        <Fact icon={MapPin} sub={venueHref ? 'The link opens in a new tab' : undefined}>
          {venueHref ? (
            <a href={venueHref} target="_blank" rel="noopener noreferrer" className="kz-focus text-event-accent underline-offset-4 hover:underline">
              Online
            </a>
          ) : (
            event.venue || 'Venue to be announced'
          )}
        </Fact>
        <Fact icon={Users} sub={event.maximumParticipants ? `${event.maximumParticipants} seats` : 'Open to every member'}>
          {formatText(event)}
        </Fact>
        <Fact
          icon={Clock}
          sub={deadlinePassed ? undefined : [clock(event.registrationDeadline), closesIn].filter(Boolean).join(', ')}
        >
          {deadlinePassed ? 'Registration has closed' : `Registration closes ${day(event.registrationDeadline)}`}
        </Fact>
        <Fact icon={Sparkles} sub="Organised by">
          {by}
        </Fact>
      </ul>
    </header>
  );
}

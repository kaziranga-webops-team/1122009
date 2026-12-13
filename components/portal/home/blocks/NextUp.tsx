'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, CalendarClock, MapPin } from 'lucide-react';
import type { EventItem } from '@/types/portal';
import { eventHref, timeFmt, whenLabel } from './utils';
import { formatDateWith } from '@/lib/portal/utils/safeDate';

export const NextUp: React.FC<{
  next: EventItem | null;
  openCount: number;
  loading: boolean;
}> = ({ next, openCount, loading }) => (
  <section
    aria-label="Next up"
    className="h-full rounded-[16px] bg-surface-raised border border-hairline shadow-e-1 p-5 flex flex-col"
  >
    <p className="text-[0.8125rem] font-semibold text-ink-muted flex items-center gap-1.5">
      <CalendarClock className="w-4 h-4" aria-hidden /> Next up
    </p>

    {loading ? (
      <div className="mt-4 space-y-2.5" aria-hidden>
        <div className="h-5 w-3/4 rounded bg-surface-sunken animate-pulse" />
        <div className="h-4 w-1/2 rounded bg-surface-sunken animate-pulse" />
      </div>
    ) : next ? (
      <>
        <p className="mt-3 font-display font-extrabold text-[1.375rem] leading-tight text-ink clamp-2">{next.name}</p>
        <p className="mt-1.5 text-[0.875rem] text-ink-muted">
          <span className="font-semibold text-ink">{whenLabel(next.startDateTime)}</span>
          {' · '}
          {formatDateWith(timeFmt, next.startDateTime)}
        </p>
        {next.venue && (
          <p className="mt-1 text-[0.8125rem] text-ink-muted truncate flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden />
            {/^https?:\/\//.test(next.venue) ? 'Online' : next.venue}
          </p>
        )}
        <Link
          href={eventHref(next)}
          className="mt-auto pt-4 inline-flex items-center gap-1.5 text-[0.875rem] font-semibold text-brand hover:underline underline-offset-4"
        >
          Event details <ArrowRight className="w-4 h-4" aria-hidden />
        </Link>
      </>
    ) : (
      <>
        <p className="mt-3 font-display font-bold text-[1.125rem] text-ink">Nothing booked yet</p>
        <p className="mt-1 text-[0.875rem] text-ink-muted">
          {openCount > 0
            ? `${openCount} ${openCount === 1 ? 'event is' : 'events are'} open for registration.`
            : 'No events are open right now.'}
        </p>
        <Link
          href="/dashboard/events"
          className="mt-auto pt-4 inline-flex items-center gap-1.5 text-[0.875rem] font-semibold text-brand hover:underline underline-offset-4"
        >
          Browse events <ArrowRight className="w-4 h-4" aria-hidden />
        </Link>
      </>
    )}
  </section>
);

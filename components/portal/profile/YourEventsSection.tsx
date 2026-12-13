'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { EventItem, Registration } from '@/types/portal';
import { DEFAULT_MAIN_EVENT_ID } from '@/lib/portal/firebase/paths';
import { STATUS } from './constants';
import { when } from './utils';

interface YourEventsSectionProps {
  registrations: Registration[];
  events: Record<string, EventItem>;
  loadingRegs: boolean;
  active: number;
}

/** Your events: the latest five sign-ups, each linking to its activity. */
export function YourEventsSection({ registrations, events, loadingRegs, active }: YourEventsSectionProps) {
  return (
    <section aria-labelledby="your-events" className="rounded-[22px] border border-hairline bg-surface-raised p-5 shadow-e-1 sm:p-6">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="your-events" className="text-[1.0625rem] font-semibold text-ink">
          Your events
        </h2>
        {!loadingRegs && <span className="text-[0.875rem] text-ink-muted">{active} active</span>}
      </div>

      {loadingRegs ? (
        <div className="mt-4 space-y-2" aria-hidden>
          <div className="h-12 animate-pulse rounded-xl bg-surface-sunken" />
          <div className="h-12 animate-pulse rounded-xl bg-surface-sunken" />
        </div>
      ) : registrations.length === 0 ? (
        <div className="mt-3">
          <p className="text-[0.9375rem] text-ink-muted">You haven't signed up for anything yet.</p>
          <Link href="/dashboard/events" className="mt-3 inline-flex items-center gap-1.5 text-[0.9375rem] font-semibold text-brand hover:underline">
            Browse events <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      ) : (
        <>
          <ul className="mt-3 divide-y divide-hairline">
            {registrations.slice(0, 5).map((r) => {
              const ev = events[r.eventId];
              const href = `/dashboard/events/${r.mainEventId || ev?.mainEventId || DEFAULT_MAIN_EVENT_ID}/subevents/${ev?.slug || r.eventId}`;
              return (
                <li key={r.id}>
                  <Link href={href} className="flex items-center gap-3 py-3 hover:opacity-80">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[0.9375rem] font-medium text-ink">{ev?.name || r.eventTitle || 'Event'}</span>
                      <span className="block truncate text-[0.8125rem] text-ink-muted">
                        {when(ev?.startDateTime) || `Signed up ${when(r.createdAt)}`}
                        {r.teamName ? ` · Team ${r.teamName}` : ''}
                      </span>
                    </span>
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-[0.75rem] font-semibold ${STATUS[r.status]?.tone ?? ''}`}>
                      {STATUS[r.status]?.label ?? r.status}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <Link
            href="/dashboard/my-registrations"
            className="mt-2 inline-flex items-center gap-1.5 text-[0.9375rem] font-semibold text-brand hover:underline"
          >
            All your registrations <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </>
      )}
    </section>
  );
}

'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { EventItem } from '@/types/portal';
import { cn } from '@/lib/core/utils';
import { Button } from '@/components/portal/ui/Button';
import { formatDateWith, toDate } from '@/lib/portal/utils/safeDate';
import { eventHref, whenLabel } from './utils';

/** Three rows is a glance; the rest wait in Events. */
const MAX_ROWS = 3;

const monthFmt = new Intl.DateTimeFormat('en-IN', { month: 'short' });

/**
 * The open events this member has not joined, soonest deadline first: the
 * ones they would miss. Beside Next up on a laptop, so the top of Home says
 * both "what you are going to" and "what closes soon".
 */
export function closingSoon(open: EventItem[], joined: Set<string>, now = Date.now()): EventItem[] {
  return open
    .filter((e) => !joined.has(e.id) && (toDate(e.registrationDeadline)?.getTime() ?? 0) > now)
    .sort((a, b) => (toDate(a.registrationDeadline)?.getTime() ?? 0) - (toDate(b.registrationDeadline)?.getTime() ?? 0))
    .slice(0, MAX_ROWS);
}

/**
 * Rows share the Needs you grammar (date tile, title and one line, the
 * action on the right), so the two cards read as one family; the card fills
 * its row beside Next up with "All events" on its bottom edge.
 *
 * Radii: card 16px; rows 8px in, so 8px; the date tile 8px.
 */
export const ClosingSoon: React.FC<{ events: EventItem[]; onRegister: (e: EventItem) => void }> = ({ events, onRegister }) => (
  <section aria-labelledby="closing-soon" className="flex flex-col rounded-[16px] border border-hairline bg-surface-raised">
    <div className="px-4 pt-4 sm:px-5">
      <h2 id="closing-soon" className="font-display text-[1.0625rem] font-bold text-ink">
        Closing soon
      </h2>
      <p className="mt-0.5 text-[0.8125rem] text-ink-muted">Open events you have not joined yet</p>
    </div>

    <ul className="flex-1 p-2">
      {events.map((e) => {
        const deadline = toDate(e.registrationDeadline);
        const when = whenLabel(e.registrationDeadline);
        const urgent = /^(Today|Tomorrow)$/.test(when);
        const signed = Number(e.currentRegistrationCount) || 0;
        const cap = e.maximumParticipants || 0;
        return (
          <li key={e.id} className="grid grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-3 rounded-[8px] px-2 py-2.5 hover:bg-surface-sunken">
            {/* The deadline, as a small calendar leaf. */}
            <span className="grid h-11 w-11 place-items-center rounded-[8px] bg-surface-sunken text-center leading-none" aria-hidden>
              <span className="text-[0.625rem] font-semibold text-ink-muted">{formatDateWith(monthFmt, deadline, '–')}</span>
              <span className="font-display text-[1.125rem] font-bold text-ink nums">{deadline ? deadline.getDate() : ''}</span>
            </span>
            <span className="min-w-0">
              <Link href={eventHref(e)} className="block truncate text-[0.875rem] font-semibold text-ink hover:underline underline-offset-4">
                {e.name}
              </Link>
              <span className="block truncate text-[0.8125rem] text-ink-muted nums">
                <span className={cn(urgent && 'font-semibold text-accent')}>
                  Closes {/^(Today|Tomorrow|In )/.test(when) ? when.toLowerCase() : `on ${when}`}
                </span>
                {cap > 0 && ` · ${signed} of ${cap} taken`}
              </span>
            </span>
            {/* The same signboard Register as the event cards below. */}
            <Button type="button" variant="primary" size="sm" onClick={() => onRegister(e)}>
              Register
            </Button>
          </li>
        );
      })}
    </ul>

    <Link
      href="/dashboard/events"
      className="m-2 mt-0 flex h-11 items-center justify-center gap-1 rounded-[8px] text-[0.8125rem] font-semibold text-brand hover:bg-surface-sunken"
    >
      All events <ArrowRight className="h-3.5 w-3.5" aria-hidden />
    </Link>
  </section>
);

'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { EventItem } from '@/types/portal';
import { cn } from '@/lib/core/utils';
import { Button } from '@/components/portal/ui/Button';
import { toDate } from '@/lib/portal/utils/safeDate';
import { PosterImage } from '@/components/portal/events/PosterImage';
import { eventHref, whenLabel } from './utils';

/** Three rows is a glance; the rest wait in Events. */
const MAX_ROWS = 3;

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
 * Rows share the Needs you grammar (picture, title and one line, the
 * action on the right), so the two cards read as one family; the card fills
 * its row beside Next up with "All events" on its bottom edge.
 *
 * Radii: card 16px; rows 8px in, so 8px; the poster 6px.
 */
export const ClosingSoon: React.FC<{ events: EventItem[]; onRegister: (e: EventItem) => void }> = ({ events, onRegister }) => (
  <section aria-labelledby="closing-soon" className="flex flex-col">
    <h2 id="closing-soon" className="mb-3 font-display text-[1.0625rem] font-bold text-ink">
      Closing soon
    </h2>
    <div className="flex flex-1 flex-col rounded-[16px] border border-hairline bg-surface-raised">
    <ul className="flex-1 p-2">
      {events.map((e) => {
        const when = whenLabel(e.registrationDeadline);
        const urgent = /^(Today|Tomorrow)$/.test(when);
        const signed = Number(e.currentRegistrationCount) || 0;
        const cap = e.maximumParticipants || 0;
        return (
          <li key={e.id} className="grid grid-cols-[3rem_minmax(0,1fr)_auto] items-center gap-3 rounded-[8px] px-2 py-2.5 hover:bg-surface-sunken">
            {/* Its poster, small: people know an event by its poster first. */}
            <span className="relative block h-[3.75rem] w-12 overflow-hidden rounded-[6px]">
              <PosterImage src={e.coverImageUrl} width={120} />
            </span>
            <span className="min-w-0">
              <Link href={eventHref(e)} className="clamp-2 text-[0.875rem] font-semibold text-ink hover:underline underline-offset-4">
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
    </div>
  </section>
);

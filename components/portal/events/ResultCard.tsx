'use client';

import React from 'react';
import Link from 'next/link';
import { Trophy } from 'lucide-react';
import type { EventItem } from '@/types/portal';
import { PosterImage } from '@/components/portal/events/PosterImage';
import { formatDate } from '@/lib/portal/utils/formatDate';
import { DEFAULT_MAIN_EVENT_ID } from '@/lib/portal/tenure';

/**
 * A finished event and who won it: the poster beside the winner's name, the
 * runners-up in one line. One tap opens the event, where the rest is.
 */
export const ResultCard: React.FC<{ event: EventItem }> = ({ event }) => {
  const href = `/dashboard/events/${event.mainEventId || DEFAULT_MAIN_EVENT_ID}/subevents/${event.slug || event.id}`;
  const runners = [event.runnerUp1, event.runnerUp2].filter(Boolean).join(', ');
  return (
    <article className="relative flex h-full gap-4 rounded-[16px] border border-hairline bg-surface-raised p-3 transition-colors hover:border-hairline-strong">
      <span className="relative block aspect-[4/5] w-24 shrink-0 self-start overflow-hidden rounded-[6px]">
        <PosterImage src={event.coverImageUrl} width={240} />
      </span>
      <div className="min-w-0 flex-1 py-0.5">
        <h3 className="clamp-2 font-display text-[1rem] font-bold leading-snug text-ink">
          <Link href={href} className="after:absolute after:inset-0 after:rounded-[16px] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-brand">
            {event.name}
          </Link>
        </h3>
        <p className="mt-0.5 text-[0.8125rem] text-ink-muted">{formatDate(event.endDateTime || event.startDateTime, false)}</p>
        {event.winner ? (
          <p className="mt-2.5 flex items-start gap-1.5 text-[0.9375rem] font-semibold leading-snug text-ink">
            <Trophy className="mt-0.5 h-4 w-4 shrink-0 text-event-accent" aria-label="Winner:" />
            <span className="clamp-2">{event.winner}</span>
          </p>
        ) : (
          <p className="mt-2.5 text-[0.875rem] text-ink-muted">Results are on the event&rsquo;s page.</p>
        )}
        {runners && <p className="clamp-2 mt-1 text-[0.8125rem] leading-snug text-ink-muted">Runners-up: {runners}</p>}
      </div>
    </article>
  );
};

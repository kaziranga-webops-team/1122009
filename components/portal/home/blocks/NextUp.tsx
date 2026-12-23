'use client';

import React from 'react';
import Link from 'next/link';
import { CalendarPlus, Clock, MapPin } from 'lucide-react';
import type { EventItem } from '@/types/portal';
import { PosterImage } from '@/components/portal/events/PosterImage';
import { generateGoogleCalendarUrl } from '@/components/portal/events/activity-page/calendar';
import { placeOf } from '@/components/portal/tickets/ticketInfo';
import { getRegionArt } from '@/components/portal/patterns/region-art/regionArt';
import { Avatar } from '@/components/portal/layout/Navbar';
import { formatDateWith } from '@/lib/portal/utils/safeDate';
import { dayFmt, eventHref, timeFmt, whenLabel } from './utils';

/** The people line: you, and how many are going with you. Never other members' names or faces. */
function Going({ me, count }: { me: { name: string; avatarUrl?: string }; count: number }) {
  const others = Math.max(0, count - 1);
  return (
    <p className="flex items-center gap-2 text-[0.8125rem] text-ink-muted">
      <Avatar src={me.avatarUrl} name={me.name} className="h-7 w-7 shrink-0 text-[0.7rem]" />
      <span>
        <span className="font-semibold text-ink">You&rsquo;re in</span>
        {others > 0 && `, with ${others} ${others === 1 ? 'other' : 'others'}`}
      </span>
    </p>
  );
}

/**
 * The event this member goes to next, led by its poster: what, when and where
 * at a glance, who is going, and the two things to do about it. The whole
 * card opens the event; the calendar button sits above that link.
 *
 * Radii: card 16px, 12px padding, so the poster sits at the small 6px step.
 */
export const NextUp: React.FC<{ next: EventItem; me: { name: string; avatarUrl?: string }; region?: string | null }> = ({ next, me, region }) => {
  const art = getRegionArt(region);
  const soon = whenLabel(next.startDateTime);
  const started = new Date(next.startDateTime).getTime() <= Date.now();
  const date = formatDateWith(dayFmt, next.startDateTime);
  return (
    <section aria-labelledby="next-up" className="flex h-full flex-col">
      <h2 id="next-up" className="mb-3 font-display text-[1.0625rem] font-bold text-ink">
        Next up for you
      </h2>
      <div className="group relative flex flex-1 flex-col overflow-hidden rounded-[16px] border border-hairline bg-surface-raised transition-colors hover:border-hairline-strong">
        {/* The member's own regional craft, as the border on the card. Home's one strong pattern. */}
        <art.BandPattern size="sm" />
        <div className="flex flex-1 gap-4 p-3 sm:gap-5">
        <span className="relative block aspect-[4/5] w-[7.5rem] shrink-0 self-start overflow-hidden rounded-[6px] sm:w-[10.5rem]">
          <PosterImage src={next.coverImageUrl} width={420} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col py-1 pr-1">
          <h3 className="clamp-3 font-display text-[1.25rem] font-extrabold leading-tight text-ink sm:text-[1.5rem]">
            <Link href={eventHref(next)} className="after:absolute after:inset-0 after:rounded-[16px] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-brand">
              {next.name}
            </Link>
          </h3>
          <ul className="mt-2.5 space-y-1.5 text-[0.875rem] text-ink-muted">
            <li className="flex items-start gap-2">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-event-accent" aria-hidden />
              <span>
                {started ? (
                  <>
                    <span className="font-semibold text-ink">On now</span>
                    {next.endDateTime && `, until ${formatDateWith(dayFmt, next.endDateTime)}`}
                  </>
                ) : (
                  <>
                    <span className="font-semibold text-ink">{soon}</span>
                    {soon !== date && `, ${date}`}, {formatDateWith(timeFmt, next.startDateTime)}
                  </>
                )}
              </span>
            </li>
            {next.venue && (
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-event-accent" aria-hidden />
                <span className="clamp-2">{placeOf(next)}</span>
              </li>
            )}
          </ul>
        </div>
        </div>
        {/* Who is going, and the one extra thing to do, along the bottom of the card. */}
        <div className="flex items-center justify-between gap-3 border-t border-hairline py-1.5 pl-3 pr-2">
          <Going me={me} count={Number(next.currentRegistrationCount) || 0} />
          <a
            href={generateGoogleCalendarUrl(next)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Add ${next.name} to Google Calendar`}
            title="Add to Google Calendar"
            className="relative z-10 grid h-11 w-11 place-items-center rounded-[10px] text-ink hover:bg-surface-sunken"
          >
            <CalendarPlus className="h-5 w-5" aria-hidden />
          </a>
        </div>
      </div>
    </section>
  );
};

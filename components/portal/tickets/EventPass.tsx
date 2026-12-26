'use client';

import { useState } from 'react';
import { PosterImage } from '@/components/portal/events/PosterImage';
import { usePosterShape } from '@/components/portal/events/member-events/usePosterShape';
import { cdnImage } from '@/lib/content/api';
import { getOptimizedImageUrl } from '@/lib/portal/utils/imageFormatter';
import { formatDateWith } from '@/lib/portal/utils/safeDate';
import type { EventItem } from '@/types/portal';
import { bookingNo, placeOf } from './ticketInfo';

const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', ...o });
const DAY = fmt({ day: 'numeric' });
const MONTH = fmt({ month: 'long' });
const WEEKDAY = fmt({ weekday: 'long' });
const TIME = fmt({ hour: 'numeric', minute: '2-digit' });

/**
 * A member's own ticket, on plain cut paper with straight edges, framed by
 * the gamosa weave. The poster keeps its own shape, whole: a tall
 * one stands beside the date, a wide one lies across the top with the date
 * under it. The one ticket for both the congratulations screen and "Your
 * ticket" in My registrations.
 */
export function EventPass({ event, name, teamName, registrationId }: { event: EventItem; name: string; teamName?: string | null; registrationId: string }) {
  const src = getOptimizedImageUrl(event.coverImageUrl) || null;
  const [failed, setFailed] = useState(false);
  const [shape, onLoad] = usePosterShape(src);
  const tall = shape < 1.15;

  return (
    <article className="ed-woven bg-[#fffdf6] text-[#1c130c] shadow-[0_18px_34px_-20px_rgba(0,0,0,0.6)]">
      <div className="p-4">
        <div className={tall ? 'grid grid-cols-[54%_1fr] gap-4' : 'space-y-3.5'}>
          <div className="relative self-start overflow-hidden rounded-[3px]" style={{ aspectRatio: shape }}>
            {src && !failed ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={cdnImage(src, 640)} alt="" decoding="async" onLoad={onLoad} onError={() => setFailed(true)} className="h-full w-full object-contain" />
            ) : (
              <PosterImage src={null} width={320} />
            )}
          </div>
          <When event={event} stacked={tall} />
        </div>

        <h3 className="kz-serif mt-3.5 text-[1.4rem] leading-[1.2] [text-wrap:balance]">{event.name}</h3>
        <p className="mt-1 text-[0.9375rem] leading-snug text-[#1c130c]/75">{placeOf(event)}</p>

        {/* Whose ticket it is, on its own line like the name written on a real one. */}
        <dl className="mt-4 flex items-end justify-between gap-4 border-t border-[#1c130c]/15 pt-3">
          <div className="min-w-0">
            <dt className="sr-only">Name</dt>
            <dd className="truncate text-[1rem] font-bold">{name}</dd>
            {teamName && <dd className="truncate text-[0.875rem] text-[#1c130c]/75">Team {teamName}</dd>}
          </div>
          <div className="shrink-0">
            <dt className="sr-only">Booking ID</dt>
            <dd className="font-[family-name:var(--kz-f-sign)] text-[0.8rem] text-[#1c130c]/75">{bookingNo(registrationId)}</dd>
          </div>
        </dl>
      </div>
    </article>
  );
}

/** The day, big, in the ticket's one red; the rest of the date beside or under it. */
function When({ event, stacked }: { event: EventItem; stacked: boolean }) {
  const at = event.startDateTime;
  const day = formatDateWith(DAY, at);
  if (!day) return <p className="text-[0.9375rem] font-semibold">Date to be announced</p>;
  return (
    <div className={stacked ? 'min-w-0 self-center' : 'flex items-center gap-3.5'}>
      <p className={`kz-serif leading-none text-[#c8102e] ${stacked ? 'text-[4rem]' : 'text-[3rem]'}`}>{day}</p>
      <div className={`min-w-0 leading-snug ${stacked ? 'mt-1' : ''}`}>
        <p className="text-[1.125rem] font-bold">{formatDateWith(MONTH, at)}</p>
        <p className="text-[0.9375rem] text-[#1c130c]/75">
          {formatDateWith(WEEKDAY, at)}
          {stacked ? <br /> : ', '}
          {formatDateWith(TIME, at)}
        </p>
      </div>
    </div>
  );
}

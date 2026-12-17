'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check, ImageOff } from 'lucide-react';
import type { EventItem } from '@/types/portal';
import { getOptimizedImageUrl } from '@/lib/portal/utils/imageFormatter';
import { DEFAULT_MAIN_EVENT_ID } from '@/lib/portal/tenure';

export const eventHref = (e: EventItem) =>
  `/dashboard/events/${e.mainEventId || DEFAULT_MAIN_EVENT_ID}/subevents/${e.slug || e.id}`;


const IST = 'Asia/Kolkata';
const when = (iso?: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const day = d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: IST });
  const time = d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: IST });
  return `${day} · ${time}`;
};

/**
 * An event on the Events page, as one card: its poster in a tall (4:5)
 * frame, then a box with its name, when, its festival and a tick when the
 * member is in. The card's edge is a soft neutral line, never a colour of
 * its own, so it sits well around a poster of any palette. The poster is
 * shown whole (another shape sits over a soft blur of itself, never
 * cropped). One tap opens the event's page.
 */
export function PosterTile({
  event,
  isRegistered,
  festival,
}: {
  event: EventItem;
  isRegistered: boolean;
  /** The festival it is part of, if any. */
  festival?: string;
}) {
  const [broken, setBroken] = useState(false);
  const src = broken ? null : getOptimizedImageUrl(event.coverImageUrl);
  const date = when(event.startDateTime);

  return (
    <Link
      href={eventHref(event)}
      className="group flex h-full flex-col overflow-hidden rounded-[14px] border border-hairline bg-surface-raised shadow-[0_6px_18px_-14px_rgba(28,19,12,0.45)] transition-[transform,box-shadow,border-color] duration-300 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-hairline-strong hover:shadow-[0_22px_40px_-26px_rgba(28,19,12,0.6)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
    >
      <span className="relative block aspect-[4/5] w-full overflow-hidden bg-surface-tint">
        {src ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-xl" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt={`Poster for ${event.name}`}
              loading="lazy"
              decoding="async"
              onError={() => setBroken(true)}
              className="relative h-full w-full object-contain transition-transform duration-700 group-hover:scale-[1.03]"
            />
          </>
        ) : (
          <span className="flex h-full w-full flex-col items-center justify-center gap-2 text-ink-muted">
            <ImageOff className="h-7 w-7" aria-hidden />
            <span className="text-[0.8rem]">Poster coming soon</span>
          </span>
        )}
      </span>

      <span className="flex flex-1 flex-col gap-1 border-t border-hairline px-3 pb-3 pt-2.5 sm:px-3.5 sm:pb-3.5 sm:pt-3">
        <span className="kz-serif clamp-2 text-[1rem] leading-snug text-ink group-hover:text-event-accent sm:text-[1.06rem]">
          {event.name}
        </span>
        {date && <span className="text-[0.78rem] text-ink-muted sm:text-[0.8125rem]">{date}</span>}
        {festival && <span className="truncate text-[0.76rem] font-semibold text-ink-muted">{festival}</span>}
        {isRegistered && (
          <span className="mt-auto inline-flex items-center gap-1 pt-1.5 text-[0.78rem] font-bold text-signal-live">
            <Check className="h-3.5 w-3.5" aria-hidden />
            You&rsquo;re in
          </span>
        )}
      </span>
    </Link>
  );
}

/** Where a card will be while the list loads. */
export function PosterSkeleton() {
  return (
    <span className="block overflow-hidden rounded-[14px] border border-hairline bg-surface-raised">
      <span className="block aspect-[4/5] w-full animate-pulse bg-surface-sunken" />
      <span className="block space-y-2 p-3.5">
        <span className="block h-4 w-4/5 animate-pulse rounded bg-surface-tint" />
        <span className="block h-3 w-1/2 animate-pulse rounded bg-surface-tint" />
      </span>
    </span>
  );
}

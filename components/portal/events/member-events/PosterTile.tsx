'use client';

import { useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { Check, ImageOff } from 'lucide-react';
import type { EventItem } from '@/types/portal';
import { getOptimizedImageUrl } from '@/lib/portal/utils/imageFormatter';
import { cdnImage } from '@/lib/content/api';
import { cn } from '@/lib/core/utils';
import { DEFAULT_MAIN_EVENT_ID } from '@/lib/portal/tenure';
import { getActivityStatus } from '@/components/portal/events/activity-page/utils';
import { usePosterShape } from './usePosterShape';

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
 * An event as one card in a PosterRail (it is the row's list item): its poster
 * in the poster's own shape, then a box with its name, when, its festival and a
 * tick when the member is in. A tall poster makes a tall card and a wide one a
 * wide card, so nothing is cropped or padded. One firm line in the ink colour
 * runs all the way round, so the card stands clear of the page whatever the
 * poster's palette. The card stays still under the pointer. Tapping it opens
 * the event; its one button says what comes next: Register (straight to the
 * form, ours or the event's Google Form) while seats are open, View event
 * otherwise.
 */
export function PosterTile({
  event,
  isRegistered,
  festival,
  phoneOnly,
}: {
  event: EventItem;
  isRegistered: boolean;
  /** The festival it is part of, if any. */
  festival?: string;
  /** Past the rows' "Show more", but still in the phone's carousel. */
  phoneOnly?: boolean;
}) {
  const [broken, setBroken] = useState(false);
  const direct = getOptimizedImageUrl(event.coverImageUrl);
  const src = broken || !direct ? null : cdnImage(direct, 640);
  const [shape, onLoad] = usePosterShape(src);
  const date = when(event.startDateTime);
  const href = eventHref(event);
  const { canRegister, googleForm } = getActivityStatus(event, isRegistered, null);

  return (
    <li className={cn('ev-slot snap-start', phoneOnly && 'sm:hidden')} style={{ '--shape': shape } as CSSProperties}>
      <article className="relative flex h-full flex-col overflow-hidden rounded-[14px] border-[2.5px] border-ink/70 bg-surface-raised transition-colors hover:border-ink">
        <span className="block w-full overflow-hidden bg-surface-tint" style={{ aspectRatio: shape }}>
          {src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={src}
              alt={`Poster for ${event.name}`}
              loading="lazy"
              decoding="async"
              onLoad={onLoad}
              onError={() => setBroken(true)}
              className="h-full w-full object-contain"
            />
          ) : (
            <span className="flex h-full w-full flex-col items-center justify-center gap-2 text-ink-muted">
              <ImageOff className="h-7 w-7" aria-hidden />
              <span className="text-[0.8rem]">Poster coming soon</span>
            </span>
          )}
        </span>

        <div className="flex flex-1 flex-col gap-1 border-t border-hairline p-3">
          <h3 className="kz-serif clamp-2 text-[1rem] leading-snug text-ink sm:text-[1.06rem]">
            {/* The whole card opens the event; the button below sits on top of that. */}
            <Link href={href} className="after:absolute after:inset-0 after:rounded-[12px] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ink">
              {event.name}
            </Link>
          </h3>
          {date && <p className="text-[0.78rem] text-ink-muted sm:text-[0.8125rem]">{date}</p>}
          {festival && <p className="truncate text-[0.76rem] font-semibold text-ink-muted">{festival}</p>}
          {isRegistered && (
            <p className="inline-flex items-center gap-1 text-[0.78rem] font-bold text-signal-live">
              <Check className="h-3.5 w-3.5" aria-hidden />
              You&rsquo;re in
            </p>
          )}
          <div className="mt-auto pt-2">
            <Link
              href={!canRegister ? href : googleForm ?? `${href}?register=1`}
              {...(canRegister && googleForm ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              aria-label={`${canRegister ? 'Register for' : 'View'} ${event.name}`}
              className={cn(
                'relative z-10 flex h-10 items-center justify-center rounded-[8px] text-[0.875rem] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-surface-raised',
                canRegister ? 'bg-event-accent text-event-accent-contrast hover:bg-event-accent/90' : 'border border-ink/40 text-ink hover:bg-surface-sunken'
              )}
            >
              {canRegister ? 'Register' : 'View event'}
            </Link>
          </div>
        </div>
      </article>
    </li>
  );
}

/** Where a card will be while the list loads, in the usual 4:5. */
export function PosterSkeleton() {
  return (
    <li className="ev-slot" style={{ '--shape': 0.8 } as CSSProperties}>
      <span className="block overflow-hidden rounded-[14px] border-[2.5px] border-ink/20 bg-surface-raised">
        <span className="block aspect-[4/5] w-full animate-pulse bg-surface-sunken" />
        <span className="block space-y-2 p-3.5">
          <span className="block h-4 w-4/5 animate-pulse rounded bg-surface-tint" />
          <span className="block h-3 w-1/2 animate-pulse rounded bg-surface-tint" />
        </span>
      </span>
    </li>
  );
}

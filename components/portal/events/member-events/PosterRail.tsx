'use client';

import { useRef, type ReactNode } from 'react';
import RailArrows from '@/components/kz/RailArrows';
import { cn } from '@/lib/core/utils';

/**
 * Event cards side by side, each as wide as its own poster asks (PosterTile).
 * On a phone it is a simple carousel: swipe sideways, and the next card always
 * peeks in at the edge, so a section takes one screen however many events it
 * holds, and arrows stand under it. From 640px up the cards fill rows, all the posters in a row at one
 * height, tall ones narrow and wide ones wide.
 */
export function PosterRail({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  const rail = useRef<HTMLUListElement>(null);
  return (
    <div>
    <ul
      ref={rail}
      aria-label={label}
      className={cn(
        '-mx-4 flex snap-x snap-mandatory scroll-px-4 items-start gap-3 overflow-x-auto overscroll-x-contain px-4 pb-4 pt-1 no-scrollbar',
        'sm:mx-0 sm:flex-wrap sm:items-stretch sm:gap-4 sm:overflow-visible sm:p-0',
        className
      )}
    >
      {children}
      {/* Takes up what the last row leaves over, so its cards are not stretched. */}
      <li aria-hidden className="hidden h-0 basis-0 grow-[1000] sm:block" />
    </ul>
    <RailArrows rail={rail} tone="portal" />
    </div>
  );
}

'use client';

import { useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import RailArrows from '@/components/kz/RailArrows';
import { cn } from '@/lib/core/utils';
import { getOptimizedImageUrl } from '@/lib/portal/utils/imageFormatter';

export interface FestivalSummary {
  id: string;
  name: string;
  coverImageUrl: string | null;
  /** Its events this member can see. */
  count: number;
  /** "20–27 Dec". */
  span: string;
}

/**
 * A festival that is on, kept simple and light: its image, then its name
 * and an arrow. Tapping it narrows the Events page to its events. No
 * patterns, blur or extra layers, so it costs next to nothing to draw; the
 * image loads only when it scrolls into view.
 */
export function FestivalBanner({ festival, onOpen }: { festival: FestivalSummary; onOpen: () => void }) {
  const cover = getOptimizedImageUrl(festival.coverImageUrl);
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`${festival.name}: ${festival.count} events${festival.span ? `, ${festival.span}` : ''}. Show only its events`}
      className="kz-focus group block w-full overflow-hidden rounded-[14px] border border-hairline bg-surface-raised text-left transition-colors hover:border-hairline-strong"
    >
      <span className="block aspect-[16/9] w-full bg-surface-tint">
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover} alt="" loading="lazy" decoding="async" className="h-full w-full object-contain" />
        ) : (
          <span className="kz-serif grid h-full w-full place-items-center text-[2rem] text-ink-muted" aria-hidden>
            {festival.name.charAt(0)}
          </span>
        )}
      </span>
      <span className="flex items-center gap-3 px-3.5 py-3">
        <span className="kz-serif min-w-0 flex-1 truncate text-[1.08rem] leading-tight text-ink">{festival.name}</span>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[8px] bg-[#e3a936] text-[#1c130c]" aria-hidden>
          <ArrowRight className="h-4 w-4" />
        </span>
      </span>
    </button>
  );
}

/**
 * The festivals that are on: one sits at a modest width; several sit side
 * by side (a sideways row on a phone, a grid on wider screens).
 */
export function FestivalRow({ festivals, onOpen }: { festivals: FestivalSummary[]; onOpen: (id: string) => void }) {
  const one = festivals.length === 1;
  const rail = useRef<HTMLUListElement>(null);
  return (
    <div>
    <ul
      ref={rail}
      aria-label="Festivals on now"
      className={cn(
        one
          ? 'block sm:max-w-sm'
          : '-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 no-scrollbar sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-3'
      )}
    >
      {festivals.map((f) => (
        <li key={f.id} className={cn(one ? '' : 'w-[72%] shrink-0 snap-start sm:w-auto')}>
          <FestivalBanner festival={f} onOpen={() => onOpen(f.id)} />
        </li>
      ))}
    </ul>
    <RailArrows rail={rail} tone="portal" className="mt-3" />
    </div>
  );
}

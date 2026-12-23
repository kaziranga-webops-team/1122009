'use client';

import React, { useRef } from 'react';
import RailArrows from '@/components/kz/RailArrows';
import { MapPin } from 'lucide-react';
import { BlockHeader } from './BlockHeader';
import { dayFmt } from './utils';
import { formatDateWith } from '@/lib/portal/utils/safeDate';

export interface MeetupCardData {
  key: string;
  venue: string;
  date: string;
  time: number;
  poster?: string;
  instagram?: string;
}

/** "1/9/2025" (day/month/year, as the sheet writes it) to a timestamp. */
export function parseSheetDate(s: string): number | null {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec((s || '').trim());
  if (!m) return null;
  const t = Date.UTC(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  return Number.isFinite(t) ? t : null;
}

export const Meetups: React.FC<{ title: string; items: MeetupCardData[] }> = ({ title, items }) => {
  const rail = useRef<HTMLUListElement>(null);
  return (
  <section aria-label={title}>
    <BlockHeader title={title} href="/meetups" />
    <ul ref={rail} className="flex lg:grid lg:grid-cols-3 gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory -mx-1 px-1 pb-1">
      {items.map((m) => (
        <li key={m.key} className="snap-start shrink-0 w-[78%] sm:w-[46%] lg:w-auto">
          <a
            href={m.instagram || '/meetups'}
            target={m.instagram ? '_blank' : undefined}
            rel={m.instagram ? 'noopener noreferrer' : undefined}
            className="flex items-center gap-3 p-3 rounded-[16px] bg-surface-raised border border-hairline shadow-e-1 hover:border-hairline-strong transition-colors"
          >
            {m.poster ? (
              <img src={m.poster} alt="" loading="lazy" className="w-14 h-14 rounded-xl object-cover shrink-0 bg-surface-sunken" />
            ) : (
              <span className="grid place-items-center w-14 h-14 rounded-xl bg-surface-sunken text-ink-muted shrink-0">
                <MapPin className="w-5 h-5" aria-hidden />
              </span>
            )}
            <div className="min-w-0">
              <p className="text-[0.9375rem] font-semibold text-ink truncate">{m.venue}</p>
              <p className="text-[0.8125rem] text-ink-muted">{formatDateWith(dayFmt, m.time)}</p>
            </div>
          </a>
        </li>
      ))}
    </ul>
    <RailArrows rail={rail} tone="portal" className="mt-3" />
  </section>
  );
};

'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { EventItem, Registration } from '@/types/portal';
import { useLeaderboard } from '@/components/leaderboard/useLeaderboard';
import { toRegion } from '@/lib/portal/regions';
import { toDate } from '@/lib/portal/utils/safeDate';
import { REGION_THEMES } from '@/components/portal/home/RegionArt';

/**
 * "This term", worn like a lanyard pass beside the member card: what the
 * member card does not say. How many events you have joined, how many are
 * still ahead, and where your region stands on the leaderboard.
 *
 * Flat on purpose: the member card beside it carries the page's one offset
 * shadow. Laptops show it upright (a pass on a lanyard, the slot at the top);
 * phones show the same three numbers in a row under the member card.
 *
 * Radii: card 16px; the slot full.
 */
export function TermPass({
  region,
  term,
  level,
  registrations,
  events,
  loading,
}: {
  region?: string;
  term?: string;
  level?: string;
  registrations: Registration[];
  events: EventItem[];
  loading: boolean;
}) {
  const { data: board } = useLeaderboard();
  const home = toRegion(region);
  const standing = home ? board?.standings.find((s) => s.region === home) : undefined;
  const regions = board?.standings.length ?? 0;
  const accent = home ? REGION_THEMES[home]?.accent : undefined;

  const joined = registrations.filter((r) => r.status === 'CONFIRMED' || r.status === 'WAITLISTED');
  const startOf = new Map(events.map((e) => [e.id, toDate(e.startDateTime)?.getTime() ?? null]));
  const now = Date.now();
  const ahead = joined.filter((r) => (startOf.get(r.eventId) ?? 0) > now).length;

  const stats: { value: string; label: string }[] = [
    { value: loading ? '–' : String(joined.length), label: joined.length === 1 ? 'event joined' : 'events joined' },
    { value: loading ? '–' : String(ahead), label: 'still ahead' },
    {
      value: standing ? `#${standing.rank}` : '–',
      label: standing ? `${home}, of ${regions}` : 'region place',
    },
  ];

  return (
    <section
      aria-labelledby="term-pass"
      className="relative flex flex-col rounded-[16px] border border-hairline bg-surface-raised p-4 lg:p-5 lg:pt-7"
    >
      {/* The lanyard slot: what makes it read as a pass, not another card. */}
      <span aria-hidden className="absolute left-1/2 top-3 hidden h-1.5 w-12 -translate-x-1/2 rounded-full bg-surface-sunken ring-1 ring-hairline lg:block" />

      <div className="flex items-baseline justify-between gap-3 lg:block">
        <h3 id="term-pass" className="font-display text-[1.0625rem] font-bold text-ink lg:text-[1.25rem]">
          This term
        </h3>
        <p className="text-[0.8125rem] text-ink-muted lg:mt-0.5">{[term, level].filter(Boolean).join(' · ') || 'Kaziranga House'}</p>
      </div>

      <dl className="mt-3 grid grid-cols-3 gap-3 lg:mt-5 lg:flex-1 lg:grid-cols-1 lg:content-start lg:gap-4">
        {stats.map((s, i) => (
          <div key={s.label} className="min-w-0 lg:border-t lg:border-hairline lg:pt-4">
            <dt className="sr-only">{s.label}</dt>
            <dd
              className="font-display text-[1.5rem] font-bold leading-none text-ink nums lg:text-[2rem]"
              style={i === 2 && accent ? { color: accent } : undefined}
            >
              {s.value}
            </dd>
            <dd className="mt-1 truncate text-[0.75rem] text-ink-muted lg:text-[0.8125rem]">{s.label}</dd>
          </div>
        ))}
      </dl>

      <Link
        href="/dashboard/house-cup"
        className="mt-4 hidden h-11 items-center justify-center gap-1 rounded-[8px] text-[0.8125rem] font-semibold text-brand hover:bg-surface-sunken lg:flex"
      >
        Leaderboard <ArrowRight className="h-3.5 w-3.5" aria-hidden />
      </Link>
    </section>
  );
}

'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { EventItem, Registration } from '@/types/portal';
import { useLeaderboard } from '@/components/leaderboard/useLeaderboard';
import { toRegion } from '@/lib/portal/regions';
import { toDate } from '@/lib/portal/utils/safeDate';
import { REGION_THEMES } from '@/components/portal/home/RegionArt';
import { cn } from '@/lib/core/utils';

/**
 * "This term": what the member card does not say. How many events you have
 * joined, how many are still ahead, and where your region stands. Three
 * numbers side by side, split by hairlines, so it reads in one glance.
 *
 * Flat on purpose: the member card beside it carries the page's one offset
 * shadow. It stretches to fill its column (flex-1 from the parent), with the
 * numbers kept at the bottom edge so the column ends where the member card
 * does. With nothing joined yet it says what to do instead of showing zeros
 * alone.
 *
 * Radii: card 16px.
 */
export function TermPass({
  region,
  term,
  level,
  registrations,
  events,
  loading,
  className,
}: {
  region?: string;
  term?: string;
  level?: string;
  registrations: Registration[];
  events: EventItem[];
  loading: boolean;
  className?: string;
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
  const empty = !loading && joined.length === 0;

  const stats: { value: string; label: string; color?: string }[] = [
    { value: loading ? '–' : String(joined.length), label: joined.length === 1 ? 'event joined' : 'events joined' },
    { value: loading ? '–' : String(ahead), label: 'still ahead' },
    {
      value: standing ? `#${standing.rank}` : '–',
      label: standing ? `${home}, of ${regions}` : 'region place',
      color: standing ? accent : undefined,
    },
  ];

  return (
    <section
      aria-labelledby="term-pass"
      className={cn('flex flex-col justify-between gap-4 rounded-[16px] border border-hairline bg-surface-raised p-4 sm:p-5', className)}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 id="term-pass" className="font-display text-[1.0625rem] font-bold text-ink">
            This term
          </h3>
          <p className="mt-0.5 truncate text-[0.8125rem] text-ink-muted">
            {[term, level].filter(Boolean).join(' · ') || 'Kaziranga House'}
          </p>
        </div>
        <Link
          href="/dashboard/house-cup"
          className="-mr-2 -mt-1 inline-flex h-10 shrink-0 items-center gap-1 rounded-[8px] px-2 text-[0.8125rem] font-semibold text-brand hover:bg-surface-sunken"
        >
          Leaderboard <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      </div>

      <div>
        <dl className="grid grid-cols-3 divide-x divide-hairline">
          {stats.map((s) => (
            <div key={s.label} className="min-w-0 px-3 first:pl-0 last:pr-0">
              <dt className="sr-only">{s.label}</dt>
              <dd className="font-display text-[1.625rem] font-bold leading-none text-ink nums" style={s.color ? { color: s.color } : undefined}>
                {s.value}
              </dd>
              <dd className="mt-1.5 truncate text-[0.8125rem] text-ink-muted">{s.label}</dd>
            </div>
          ))}
        </dl>
        {empty && (
          <p className="mt-3 border-t border-hairline pt-3 text-[0.8125rem] text-ink-muted">
            Nothing joined yet this term.{' '}
            <Link href="/dashboard/events" className="font-semibold text-brand hover:underline underline-offset-4">
              Find an event
            </Link>
          </p>
        )}
      </div>
    </section>
  );
}

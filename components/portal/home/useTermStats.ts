'use client';

import type { EventItem, Registration } from '@/types/portal';
import { useLeaderboard } from '@/components/leaderboard/useLeaderboard';
import { toRegion } from '@/lib/portal/regions';
import { toDate } from '@/lib/portal/utils/safeDate';
import { REGION_THEMES } from '@/components/portal/home/RegionArt';

export interface TermStat {
  value: string;
  /** Small text after the value, e.g. "/10" after a rank. */
  suffix?: string;
  label: string;
  /** The region's poster colour, for the region's place. */
  color?: string;
}

/**
 * A member's term in three numbers, for the member card: events joined, how
 * many of those are still ahead, and where their region stands on the
 * leaderboard. Shown as "–" while loading.
 */
export function useTermStats(region: string | undefined, registrations: Registration[], events: EventItem[], loading: boolean): TermStat[] {
  const { data: board } = useLeaderboard();
  const home = toRegion(region);
  const standing = home ? board?.standings.find((s) => s.region === home) : undefined;
  const regions = board?.standings.length ?? 0;

  const joined = registrations.filter((r) => r.status === 'CONFIRMED' || r.status === 'WAITLISTED');
  const startOf = new Map(events.map((e) => [e.id, toDate(e.startDateTime)?.getTime() ?? null]));
  const now = Date.now();
  const ahead = joined.filter((r) => (startOf.get(r.eventId) ?? 0) > now).length;

  return [
    { value: loading ? '–' : String(joined.length), label: joined.length === 1 ? 'Event joined' : 'Events joined' },
    { value: loading ? '–' : String(ahead), label: 'Still ahead' },
    {
      value: standing ? `#${standing.rank}` : '–',
      suffix: standing && regions ? `/${regions}` : undefined,
      label: 'Region rank',
      color: standing && home ? REGION_THEMES[home]?.accent : undefined,
    },
  ];
}

'use client';

import { useEffect, useMemo, useState } from 'react';
import { isMockMode } from '@/lib/firebase';
import { mockStore } from '@/lib/portal/firebase/mockStore';
import { DEFAULT_TENURE_ID } from '@/lib/portal/firebase/paths';
import { loadFeed, peekFeed } from '@/lib/feeds';
import { buildLeaderboard, emptyLeaderboard, type LeaderboardData } from '@/lib/leaderboard';

/**
 * The region leaderboard, from /api/leaderboard (worked out and cached on the
 * server, and kept for the visit by the shared feed cache). In mock mode it is
 * worked out in the browser from the mock store instead, so results published
 * locally show up straight away.
 */
export function useLeaderboard(tenure?: string): { data: LeaderboardData | undefined; isLoading: boolean } {
  const path = `/api/leaderboard${tenure ? `?tenure=${encodeURIComponent(tenure)}` : ''}`;

  const mock = useMemo(
    () =>
      isMockMode
        ? buildLeaderboard({
            events: mockStore.getEvents(),
            registrations: mockStore.getRegistrations(),
            tenureId: tenure || DEFAULT_TENURE_ID,
            defaultTenureId: DEFAULT_TENURE_ID,
            source: 'mock',
          })
        : undefined,
    [tenure]
  );

  const [live, setLive] = useState<LeaderboardData | undefined>(() =>
    isMockMode ? undefined : peekFeed<LeaderboardData>(path)
  );

  useEffect(() => {
    if (isMockMode) return;
    let alive = true;
    setLive(peekFeed<LeaderboardData>(path));
    void loadFeed<LeaderboardData>(path).then((v) => {
      if (!alive) return;
      // A failed load shows the empty board rather than a loader that never ends.
      if (v === null) console.warn('[leaderboard] could not load');
      setLive(v ?? emptyLeaderboard(tenure || DEFAULT_TENURE_ID));
    });
    return () => {
      alive = false;
    };
  }, [path, tenure]);

  const data = mock ?? live;
  return { data, isLoading: data === undefined };
}

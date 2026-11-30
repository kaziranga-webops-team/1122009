'use client';

import { useQuery } from '@tanstack/react-query';
import { isMockMode } from '@/lib/firebase';
import { mockStore } from '@/lib/portal/firebase/mockStore';
import { DEFAULT_TENURE_ID } from '@/lib/portal/firebase/paths';
import { buildLeaderboard, emptyLeaderboard, type LeaderboardData } from '@/lib/leaderboard';

/**
 * The region leaderboard, from /api/leaderboard (worked out and cached on the
 * server). In mock mode it is worked out in the browser from the mock store
 * instead, so results published locally show up straight away.
 */
export function useLeaderboard(tenure?: string) {
  return useQuery<LeaderboardData>({
    queryKey: ['leaderboard', tenure || 'current', isMockMode ? 'mock' : 'live'],
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      if (isMockMode) {
        return buildLeaderboard({
          events: mockStore.getEvents(),
          registrations: mockStore.getRegistrations(),
          tenureId: tenure || DEFAULT_TENURE_ID,
          defaultTenureId: DEFAULT_TENURE_ID,
          source: 'mock',
        });
      }
      try {
        const qs = tenure ? `?tenure=${encodeURIComponent(tenure)}` : '';
        const res = await fetch(`/api/leaderboard${qs}`);
        if (!res.ok) throw new Error(String(res.status));
        return (await res.json()) as LeaderboardData;
      } catch (err) {
        console.warn('[leaderboard] could not load:', err);
        return emptyLeaderboard(tenure || DEFAULT_TENURE_ID);
      }
    },
  });
}

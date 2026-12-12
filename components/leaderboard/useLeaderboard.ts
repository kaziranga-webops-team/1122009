'use client';

import { useEffect, useMemo, useState } from 'react';
import { isMockMode } from '@/lib/core/firebase';
import { mockStore } from '@/lib/portal/firebase/mockStore';
import { DEFAULT_TENURE_ID } from '@/lib/portal/firebase/paths';
import { buildLeaderboard, emptyLeaderboard, type LeaderboardData } from '@/lib/events/leaderboard';

/** Same as the server's cache: a board older than this is fetched again. */
const FRESH_MS = 5 * 60 * 1000;

/**
 * Boards loaded this visit, by URL. Not the shared feed cache (lib/core/feeds.ts),
 * which keeps a copy for the whole visit: results get published while the
 * portal is open, so the board must refresh after a few minutes.
 */
const boards = new Map<string, { data: LeaderboardData; at: number }>();

async function fetchBoard(path: string, tenureId: string): Promise<LeaderboardData> {
  try {
    const res = await fetch(path);
    if (!res.ok) throw new Error(String(res.status));
    const data = (await res.json()) as LeaderboardData;
    boards.set(path, { data, at: Date.now() });
    return data;
  } catch (err) {
    // A failed load shows the empty board rather than a loader that never
    // ends, and is not kept, so the next visit to the page tries again.
    console.warn('[leaderboard] could not load:', err);
    return emptyLeaderboard(tenureId);
  }
}

/**
 * The region leaderboard, from /api/leaderboard (worked out and cached on the
 * server). In mock mode it is worked out in the browser from the mock store
 * instead, so results published locally show up straight away.
 */
export function useLeaderboard(tenure?: string): { data: LeaderboardData | undefined; isLoading: boolean } {
  const tenureId = tenure || DEFAULT_TENURE_ID;
  const path = `/api/leaderboard${tenure ? `?tenure=${encodeURIComponent(tenure)}` : ''}`;

  const mock = useMemo(
    () =>
      isMockMode
        ? buildLeaderboard({
            events: mockStore.getEvents(),
            registrations: mockStore.getRegistrations(),
            tenureId,
            defaultTenureId: DEFAULT_TENURE_ID,
            source: 'mock',
          })
        : undefined,
    [tenureId]
  );

  // Kept with its URL, so a change of tenure never shows the previous board.
  const [live, setLive] = useState<{ path: string; data: LeaderboardData } | undefined>(() => {
    const hit = isMockMode ? undefined : boards.get(path);
    return hit ? { path, data: hit.data } : undefined;
  });

  useEffect(() => {
    if (isMockMode) return;
    const hit = boards.get(path);
    if (hit) setLive({ path, data: hit.data });
    if (hit && Date.now() - hit.at < FRESH_MS) return;
    let alive = true;
    void fetchBoard(path, tenureId).then((data) => {
      if (alive) setLive({ path, data });
    });
    return () => {
      alive = false;
    };
  }, [path, tenureId]);

  const data = mock ?? (live?.path === path ? live.data : undefined);
  return { data, isLoading: data === undefined };
}

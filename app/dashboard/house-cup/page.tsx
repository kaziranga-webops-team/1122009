'use client';

import { useAuth } from '@/context/AuthContext';
import { canUsePortalAdmin } from '@/lib/portal/permissions';
import RegionLeaderboard from '@/components/leaderboard/RegionLeaderboard';

/**
 * The leaderboard: how every region stands this term. A plain title, then the
 * board itself: your region and the gap to the next place, the top three, and
 * everyone else. Points come from taking part and from placing; the board
 * recomputes on its own as events finish.
 */
export default function LeaderboardPage() {
  const { user } = useAuth();

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <h1 className="font-display text-title-lg font-extrabold text-ink">Leaderboard</h1>
      <RegionLeaderboard
        variant="portal"
        id="leaderboard"
        highlightRegion={user?.region}
        showUnmatched={!!user && canUsePortalAdmin(user.role)}
      />
    </div>
  );
}

'use client';

import { useAuth } from '@/context/AuthContext';
import { canUsePortalAdmin } from '@/lib/portal/permissions';
import { toRegion } from '@/lib/portal/regions';
import { OrnateHeader } from '@/components/portal/patterns';
import RegionLeaderboard from '@/components/leaderboard/RegionLeaderboard';

/**
 * The House cup: how every region stands this term. Points come from taking
 * part and from placing; the board recomputes on its own as events finish.
 */
export default function HouseCupPage() {
  const { user } = useAuth();
  const region = toRegion(user?.region);

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <OrnateHeader
        title="Every region, one cup"
        subtitle={
          region
            ? `Each event you take part in earns ${region} a point; placing earns more. Here is where everyone stands this term.`
            : 'Each event you take part in earns your region a point; placing earns more. Here is where everyone stands this term.'
        }
        motif="dhol"
      />
      <RegionLeaderboard
        variant="portal"
        id="house-cup"
        highlightRegion={user?.region}
        showUnmatched={!!user && canUsePortalAdmin(user.role)}
      />
    </div>
  );
}

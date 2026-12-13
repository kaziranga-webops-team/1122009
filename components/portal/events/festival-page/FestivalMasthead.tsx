'use client';

import type { EventGroup } from '@/types/portal';
import { Badge } from '@/components/portal/ui/Badge';
import { Reveal } from '@/components/portal/ui/Motion';
import { getOptimizedImageUrl } from '@/lib/portal/utils/imageFormatter';
import { DEFAULT_FESTIVAL_COVER } from './constants';

interface FestivalMastheadProps {
  group: EventGroup;
  activityCount: number;
}

/** Full-bleed festival masthead: cover, status, name, description and how many activities. */
export function FestivalMasthead({ group, activityCount }: FestivalMastheadProps) {
  return (
    <Reveal>
      <header className="relative rounded-3xl overflow-hidden ed-stage ed-grain border border-white/10 shadow-e-3 min-h-[18rem] sm:min-h-[24rem] flex items-end">
        <img
          src={getOptimizedImageUrl(group.coverImageUrl) || DEFAULT_FESTIVAL_COVER}
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
          onError={(e) => {
            e.currentTarget.src = DEFAULT_FESTIVAL_COVER;
          }}
        />
        <div
          className="absolute inset-0 bg-linear-to-t from-stage via-stage/70 to-stage/20"
          aria-hidden
        />

        <div className="relative z-[2] p-6 sm:p-10 space-y-4 max-w-3xl">
          <Badge tone="inverse" size="sm">
            {group.status}
          </Badge>
          <h1 className="font-display font-black text-display-lg text-white">
            {group.name}
          </h1>
          {group.description && (
            <p className="text-body text-white/70 leading-relaxed max-w-2xl">
              {group.description}
            </p>
          )}
          <p className="text-caption font-semibold text-white/80">
            {activityCount} {activityCount === 1 ? 'activity' : 'activities'}
          </p>
        </div>
      </header>
    </Reveal>
  );
}

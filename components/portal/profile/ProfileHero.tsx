'use client';

import type { UserProfile } from '@/types/portal';
import { LazyAccountCard } from '@/components/portal/fx/lazy';
import { getRegionArt } from '@/components/portal/patterns/region-art/regionArt';
import { rollNumberOf } from '@/components/portal/home/MemberCard';
import { ROLE_LABELS } from '@/lib/portal/permissions';
import type { Region } from '@/lib/portal/regions';
import { communityBySlug } from '@/lib/communities/communities';
import type { CouncilRow } from '@/lib/content/api';
import { tenureOf, tierOf } from '@/lib/council/council';

interface ProfileHeroProps {
  user: UserProfile;
  seat: CouncilRow | null;
  regionName: Region | '';
  loadingRegs: boolean;
  active: number;
}

/** You: the member pass beside your name, painted in your region's folk art. */
export function ProfileHero({ user, seat, regionName, loadingRegs, active }: ProfileHeroProps) {
  const folk = getRegionArt(user.region);
  const roll = rollNumberOf(user.email);
  const communities = (user.communitySlugs ?? []).map((s) => communityBySlug(s)?.name).filter(Boolean).join(', ');

  return (
    <section aria-label="Your profile" className="relative overflow-hidden rounded-[22px] border border-hairline bg-surface-raised">
      <folk.BandPattern size="lg" className="w-full" />
      <div className={`pointer-events-none absolute inset-x-0 top-11 h-40 opacity-60 ed-fade-mask ${folk.Tile}`} aria-hidden />
      <div className="relative grid items-center gap-8 p-5 sm:p-8 md:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
        <LazyAccountCard
          user={{
            name: user.name,
            email: user.email,
            role: user.role,
            region: user.region,
            rcRegion: user.rcRegion,
            level: user.level,
            programme: user.programme,
            term: user.term,
            createdAt: user.createdAt,
            avatarUrl: user.avatarUrl,
            uid: user.uid,
            communitySlugs: user.communitySlugs,
            councilTitle: seat ? String(seat.Role || '').trim() || undefined : undefined,
            tenure: seat ? tenureOf(seat) : undefined,
            leadership: seat ? tierOf(seat) === 'leadership' : false,
          }}
          flippable
          tilt
        />
        <div className="min-w-0 space-y-5">
          <div>
            <h1 className="break-words font-display text-display-lg text-ink">{user.name}</h1>
            <p className="mt-1 text-body text-ink-muted">
              {ROLE_LABELS[user.role] ?? 'Member'}
              {communities ? ` · ${communities}` : ''}
            </p>
            <p className="mt-2 text-body text-ink-muted">
              {regionName ? (
                <>
                  {regionName} region, painted in <span className="font-semibold text-ink">{folk.tradition}</span>. {folk.blurb}
                </>
              ) : (
                'Your house, term and region are synced automatically from the house allocation sheet.'
              )}
            </p>
          </div>
          <dl className="grid grid-cols-3 gap-3 border-t border-hairline pt-5">
            <div>
              <dt className="text-caption text-ink-faint">Tickets</dt>
              <dd className="mt-1 font-display text-[1.6rem] leading-none text-ink">{loadingRegs ? '–' : active}</dd>
            </div>
            <div>
              <dt className="text-caption text-ink-faint">Region</dt>
              <dd className="mt-1 truncate text-[1rem] font-semibold text-ink">{user.allocatedRegion || regionName || user.region || '—'}</dd>
            </div>
            <div>
              <dt className="text-caption text-ink-faint">Roll no.</dt>
              <dd className="mt-1 truncate font-mono text-[0.95rem] font-semibold text-ink">{roll || '—'}</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}

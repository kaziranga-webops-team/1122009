'use client';

import { Users } from 'lucide-react';
import { cn } from '@/lib/core/utils';
import { communityBySlug } from '@/lib/communities/communities';
import { toRegion } from '@/lib/portal/regions';
import { REGION_THEMES, regionImage } from '@/components/portal/home/RegionArt';
import CommunityPatch from '@/components/communities/CommunityPatch';
import CommunityMotif from '@/components/communities/CommunityMotif';
import { BODY, DISPLAY, MONO } from '@/components/portal/fx/shared';
import { RangoliMedallion } from '@/components/portal/fx/ornament/RangoliMedallion';
import { WeaveBand } from '@/components/portal/fx/ornament/WeaveBand';
import { GOLD, ROLE_STAMP } from './constants';
import { Fact, Guilloche, Portrait } from './FaceParts';
import type { AccountCardUser } from './types';
import { rankOf, since } from './utils';

/* ─── The faces: more detail as the rank goes up ─────────────────── */

export function Face({ user, memberNo, region, hidden }: { user: AccountCardUser; memberNo: string; region?: string; hidden: boolean }) {
  const rank = rankOf(user);
  // A head with no community set yet still gets a head's card, in the house rani.
  const community =
    user.communitySlugs?.map((s) => communityBySlug(s)).find(Boolean) ??
    (rank === 'head' ? { slug: '', name: 'a community', focus: '', line: '', group: 'ideas' as const, Icon: Users, bg: '#e2387a', ink: '#fffaf0' } : undefined);
  const theRegion = toRegion(region);
  const regionKey = theRegion && theRegion !== 'Other' ? theRegion : null;
  const title =
    user.councilTitle ||
    (rank === 'head' && community ? `Head of ${community.name}` : rank === 'rc' && theRegion ? `Regional coordinator, ${theRegion}` : ROLE_STAMP[user.role]?.word ?? 'Member');

  const base = 'absolute inset-0 overflow-hidden rounded-[10px]';
  const hide = { backfaceVisibility: 'hidden' as const, WebkitBackfaceVisibility: 'hidden' as const };

  // what each rank shows: more as the rank goes up
  const facts: [string, string][] =
    rank === 'leader'
      ? [['Tenure', user.tenure ? user.tenure.replace('-', '–') : '—'], ['Region', theRegion || '—'], ['Level', user.level || '—']]
      : rank === 'rc'
        ? [['Region', theRegion || '—'], ['Tenure', user.tenure ? user.tenure.replace('-', '–') : '—'], ['Level', user.level || '—']]
        : rank === 'head'
          ? [['Runs', String(user.communitySlugs?.length || 1)], ['Region', theRegion || '—'], ['Level', user.level || '—']]
          : [['Region', theRegion || '—'], ['Level', user.level || '—'], ['Since', since(user.createdAt)]];

  if (rank === 'leader') {
    return (
      <div className={cn(base, 'text-[#f3e3b5]')} style={{ background: 'radial-gradient(120% 140% at 0% 0%, #2a2116 0%, #120d08 55%, #0b0805 100%)', ...hide }} aria-hidden={hidden || undefined}>
        <Guilloche color="#e9c56a" />
        {/* a hairline gold frame inset from the edge */}
        <span aria-hidden className="absolute inset-[7px] rounded-[6px] border border-[#d9b25a]/45" />
        <div className="relative flex h-full flex-col p-4">
          <div className="flex items-start justify-between gap-3">
            <p className={cn(DISPLAY, 'min-w-0 truncate whitespace-nowrap bg-clip-text text-[1.05rem] leading-tight text-transparent')} style={{ backgroundImage: GOLD }}>
              Kaziranga House
            </p>
            <span className={cn(MONO, 'shrink-0 whitespace-nowrap text-[0.6rem] tracking-[0.12em] text-[#d9b25a]/80')}>{memberNo}</span>
          </div>
          <div className="mt-auto flex items-end gap-3">
            <Portrait user={user} ring="#d9b25a" size={64} />
            <div className="min-w-0 flex-1">
              <p className={cn(DISPLAY, 'truncate bg-clip-text text-[1.35rem] leading-tight text-transparent')} style={{ backgroundImage: GOLD }}>
                {user.name}
              </p>
              <p className={cn(BODY, 'truncate text-[0.78rem] font-semibold text-[#f3e3b5]/90')}>{title}</p>
            </div>
          </div>
          <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-[#d9b25a]/30 pt-2">
            {facts.map(([k, v]) => (
              <Fact key={k} k={k} v={v} />
            ))}
          </dl>
        </div>
      </div>
    );
  }

  if (rank === 'rc') {
    const rk = regionKey ?? 'Chennai';
    return (
      <div className={cn(base, 'text-[#fffaf0]')} style={{ background: REGION_THEMES[rk].sky, ...hide }} aria-hidden={hidden || undefined}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={regionImage(rk, 640)} alt="" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: REGION_THEMES[rk].focus }} />
        <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#0b0805]/90 via-[#0b0805]/45 to-[#0b0805]/10" />
        <div className="relative flex h-full flex-col p-4">
          <div className="flex items-start justify-between gap-3">
            <span className={cn(BODY, 'rounded-full bg-[#fffaf0]/90 px-2.5 py-1 text-[0.68rem] font-bold text-[#1c130c]')}>{theRegion || 'Region'}</span>
            <span className={cn(MONO, 'shrink-0 whitespace-nowrap text-[0.6rem] tracking-[0.12em] opacity-80')}>{memberNo}</span>
          </div>
          <div className="mt-auto flex items-end gap-3">
            <Portrait user={user} ring="#fffaf0" size={60} />
            <div className="min-w-0 flex-1">
              <p className={cn(DISPLAY, 'truncate text-[1.3rem] leading-tight')}>{user.name}</p>
              <p className={cn(BODY, 'truncate text-[0.78rem] font-semibold opacity-90')}>{title}</p>
            </div>
          </div>
          <dl className="mt-2.5 grid grid-cols-3 gap-2 border-t border-[#fffaf0]/25 pt-2">
            {facts.map(([k, v]) => (
              <Fact key={k} k={k} v={v} />
            ))}
          </dl>
        </div>
      </div>
    );
  }

  if (rank === 'head' && community) {
    return (
      <div className={cn(base, 'kz-halftone')} style={{ background: community.bg, color: community.ink, ['--dot' as string]: 'rgba(0,0,0,0.13)', ...hide }} aria-hidden={hidden || undefined}>
        {/* the community's own drawing (code, circuits, chessboard…), with its badge cropped large */}
        <CommunityMotif slug={community.slug} className="opacity-[0.16]" />
        <span aria-hidden className="absolute -bottom-10 -right-10 opacity-20">
          <community.Icon style={{ width: 170, height: 170 }} strokeWidth={1.2} />
        </span>
        <span aria-hidden className="absolute inset-[7px] rounded-[6px] border-[1.5px] border-dashed border-current opacity-35" />
        <div className="relative flex h-full flex-col p-4">
          <div className="flex items-start justify-between gap-3">
            {community.slug ? <CommunityPatch c={community} size={34} /> : <span className={cn(DISPLAY, 'text-[1rem] leading-none')}>Kaziranga House</span>}
            <span className={cn(MONO, 'shrink-0 whitespace-nowrap text-[0.6rem] tracking-[0.12em] opacity-80')}>{memberNo}</span>
          </div>
          <div className="mt-auto flex items-end gap-3">
            <Portrait user={user} ring={community.ink} size={60} />
            <div className="min-w-0 flex-1">
              <p className={cn(DISPLAY, 'truncate text-[1.3rem] leading-tight')}>{user.name}</p>
              <p className={cn(BODY, 'truncate text-[0.78rem] font-semibold opacity-90')}>{title}</p>
            </div>
          </div>
          <dl className="mt-2.5 grid grid-cols-3 gap-2 border-t border-current/25 pt-2" style={{ borderColor: 'color-mix(in srgb, currentColor 25%, transparent)' }}>
            {facts.map(([k, v]) => (
              <Fact key={k} k={k} v={v} />
            ))}
          </dl>
        </div>
      </div>
    );
  }

  // Member: the gamosa pass. Ivory handloom with the red woven hems of the
  // gamosa, the cloth Assam welcomes every guest with: the house welcoming you.
  return (
    <div
      className={cn(base, 'text-[var(--kz-ink,#1c130c)]')}
      style={{
        background:
          'repeating-linear-gradient(0deg, rgba(120,80,30,0.035) 0 1px, transparent 1px 3px), repeating-linear-gradient(90deg, rgba(120,80,30,0.03) 0 1px, transparent 1px 3px), #fbf4e4',
        ...hide,
      }}
      aria-hidden={hidden || undefined}
    >
      <WeaveBand kind="gamosa" thickness={14} />
      <WeaveBand kind="gamosa" thickness={14} className="absolute bottom-0 left-0" />
      {/* a woven red motif, large and faint, in the corner */}
      <RangoliMedallion size={190} mono className="absolute -right-14 top-1/2 -translate-y-1/2 text-[#c8102e] opacity-[0.09]" />
      <div className="relative flex h-[calc(100%-28px)] flex-col px-4 py-3">
        <div className="flex items-start justify-between gap-3">
          <p className={cn(DISPLAY, 'min-w-0 truncate whitespace-nowrap text-[1rem] leading-tight text-[#c8102e]')}>Kaziranga House</p>
          <span className={cn(MONO, 'shrink-0 whitespace-nowrap text-[0.6rem] tracking-[0.12em] text-[#7a5a3a]')}>{memberNo}</span>
        </div>
        <div className="mt-auto flex items-end gap-3">
          <Portrait user={user} ring="#c8102e" size={60} />
          <div className="min-w-0 flex-1">
            <p className={cn(DISPLAY, 'truncate text-[1.3rem] leading-tight')}>{user.name}</p>
            <p className={cn(BODY, 'truncate text-[0.78rem] font-semibold text-[#c8102e]')}>{title}</p>
          </div>
        </div>
        <dl className="mt-2 grid grid-cols-3 gap-2 border-t border-dashed border-[#c8102e]/35 pt-1.5">
          {facts.map(([k, v]) => (
            <Fact key={k} k={k} v={v} />
          ))}
        </dl>
      </div>
    </div>
  );
}

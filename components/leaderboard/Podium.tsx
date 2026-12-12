'use client';

import { useState } from 'react';
import { type RegionStanding } from '@/lib/events/leaderboard';
import { MEDAL, type LeaderboardSkin } from './theme';
import { describeStanding } from './Standing';

interface Props {
  top: RegionStanding[];
  skin: LeaderboardSkin;
  /** Kept for callers; the cards no longer animate in. */
  play?: boolean;
  reduce?: boolean;
  compact?: boolean;
  highlightRegion?: string;
}

/** Each region's own illustrated city (public/images/regions), the same art as its stamps elsewhere. */
const artFor = (region: string) => `/images/regions/${region.toLowerCase()}-640.webp`;

/**
 * Where each card sits: the winner in the middle and highest, 2nd on the left
 * a step lower, 3rd on the right lowest, as on a podium, but flat cards
 * rather than steps. DOM (and screen-reader) order stays 1st, 2nd, 3rd.
 */
const SLOT = {
  1: 'col-start-2 row-start-1',
  2: 'col-start-1 row-start-1 mt-5 sm:mt-9',
  3: 'col-start-3 row-start-1 mt-9 sm:mt-16',
} as const;

/**
 * The top three regions as cards: the region's picture, its place on a
 * medal-coloured disc, its name and points. Nothing animates; position and
 * medal colour give the hierarchy, and the list below carries everyone else.
 */
export function Podium({ top, skin, compact, highlightRegion }: Props) {
  return (
    <ol className="grid grid-cols-3 items-start gap-2.5 sm:gap-4" aria-label="Top three regions">
      {top.map((s) => (
        <TopCard key={s.region} s={s} skin={skin} compact={compact} mine={highlightRegion === s.region} />
      ))}
    </ol>
  );
}

function TopCard({ s, skin, compact, mine }: { s: RegionStanding; skin: LeaderboardSkin; compact?: boolean; mine: boolean }) {
  const place = s.rank as 1 | 2 | 3;
  const medal = MEDAL[place];
  const [broken, setBroken] = useState(false);

  return (
    <li
      className={`relative flex min-w-0 flex-col overflow-hidden rounded-xl border bg-surface-raised ${SLOT[place]} ${mine ? 'border-[rgb(var(--gamosa))]/60' : 'border-hairline'}`}
      style={{ boxShadow: `inset 0 -3px 0 ${medal.face}` }}
    >
      <span className="sr-only">{describeStanding(s, mine)}</span>

      <div aria-hidden="true" className={`relative overflow-hidden bg-surface-sunken ${compact ? 'aspect-[4/3]' : 'aspect-square sm:aspect-[4/3]'}`}>
        {!broken && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={artFor(s.region)} alt="" loading="lazy" onError={() => setBroken(true)} className="h-full w-full object-cover" />
        )}
        {/* the place, on a disc in its medal's colour */}
        <span
          className="font-display absolute left-2 top-2 grid h-8 w-8 place-items-center rounded-full text-[1rem] font-extrabold leading-none shadow-[0_2px_6px_rgba(0,0,0,0.25)] sm:left-3 sm:top-3 sm:h-10 sm:w-10 sm:text-[1.2rem]"
          style={{ background: medal.face, color: medal.text }}
        >
          {place}
        </span>
      </div>

      <div aria-hidden="true" className="flex flex-1 flex-col px-2.5 pb-3.5 pt-2.5 sm:px-4 sm:pb-4 sm:pt-3">
        {/* Phones: smaller and allowed to wrap, so "Bengaluru" is never cut. */}
        <p className={`font-display text-[0.8rem] leading-tight [overflow-wrap:anywhere] min-[400px]:text-[0.9rem] sm:truncate sm:text-[1.25rem] ${skin.ink}`}>{s.region}</p>
        <p className={`nums mt-1 leading-none ${skin.ink}`}>
          <span className="font-display text-[1.35rem] font-extrabold sm:text-[1.9rem]">{s.points}</span>
          <span className={`ml-1 text-[0.72rem] sm:text-[0.8rem] ${skin.muted}`}>pts</span>
        </p>
        <p className={`mt-1.5 hidden text-[0.8rem] sm:block ${skin.muted}`}>
          {s.participants} {s.participants === 1 ? 'person' : 'people'} took part
        </p>
        {mine && (
          <span className={`mt-2 self-start rounded-full px-2 py-0.5 text-[0.68rem] font-semibold ${skin.tag}`}>Your region</span>
        )}
      </div>
    </li>
  );
}

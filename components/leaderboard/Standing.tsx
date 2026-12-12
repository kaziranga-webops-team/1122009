'use client';

import { Users } from 'lucide-react';
import { ordinal, type RegionStanding } from '@/lib/events/leaderboard';
import { MEDAL, type LeaderboardSkin } from './theme';

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** What a screen reader hears for one region: "1st, Mumbai, 124 points, …". */
export function describeStanding(s: RegionStanding, mine?: boolean): string {
  const parts = [s.points > 0 ? ordinal(s.rank) : 'No points yet', s.region, plural(s.points, 'point')];
  if (s.wins.first) parts.push(plural(s.wins.first, 'win'));
  if (s.wins.second) parts.push(plural(s.wins.second, 'second place'));
  if (s.wins.third) parts.push(plural(s.wins.third, 'third place'));
  if (s.wins.mentions) parts.push(plural(s.wins.mentions, 'honourable mention'));
  parts.push(`${plural(s.participants, 'participant')} across ${plural(s.events, 'event')}`);
  if (mine) parts.push('your region');
  return parts.join(', ');
}

/** Little medal stamps: gold, silver, bronze and a mention, each with a count. */
export function MedalStamps({ s }: { s: RegionStanding }) {
  const stamps = [
    { n: s.wins.first, ...MEDAL[1], title: 'Wins' },
    { n: s.wins.second, ...MEDAL[2], title: 'Second places' },
    { n: s.wins.third, ...MEDAL[3], title: 'Third places' },
  ].filter((m) => m.n > 0);
  if (!stamps.length && !s.wins.mentions) return null;
  return (
    <span aria-hidden="true" className="inline-flex items-center gap-1">
      {stamps.map((m) => (
        <span
          key={m.title}
          title={`${m.title}: ${m.n}`}
          className="font-sign nums inline-grid h-5 min-w-5 place-items-center rounded-full border border-dashed px-1 text-[0.62rem] leading-none"
          style={{ background: m.face, color: m.text, borderColor: m.cap }}
        >
          {m.n}
        </span>
      ))}
      {s.wins.mentions > 0 && (
        <span
          title={`Honourable mentions: ${s.wins.mentions}`}
          className="font-sign nums inline-grid h-5 min-w-5 place-items-center rounded-full border border-dashed border-current px-1 text-[0.62rem] leading-none opacity-70"
        >
          {s.wins.mentions}
        </span>
      )}
    </span>
  );
}

interface ListProps {
  rows: RegionStanding[];
  start: number;
  max: number;
  skin: LeaderboardSkin;
  /** Kept for callers; the rows no longer animate in. */
  play?: boolean;
  reduce?: boolean;
  highlightRegion?: string;
}

/** The regions below the podium, each with a bar for its points. */
export function StandingsList({ rows, start, max, skin, highlightRegion }: ListProps) {
  return (
    <ol start={start} className={`divide-y ${skin.hairline}`} aria-label={`Regions ranked ${ordinal(start)} and below`}>
      {rows.map((s) => {
        const mine = highlightRegion === s.region;
        const ratio = max > 0 ? Math.max(s.points / max, s.points > 0 ? 0.02 : 0) : 0;
        return (
          <li
            key={s.region}
            className={`relative grid grid-cols-[2.25rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 px-3 py-3 sm:px-4 ${skin.hairline} ${
              mine ? `${skin.rowHighlight} rounded-lg` : ''
            }`}
          >
            <span className="sr-only">{describeStanding(s, mine)}</span>
            <span aria-hidden="true" className={`font-sign nums text-[1.05rem] leading-none ${s.points > 0 ? skin.ink : skin.faint}`}>
              {s.points > 0 ? ordinal(s.rank) : '—'}
            </span>
            <span aria-hidden="true" className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
              <span className={`font-display truncate text-[1rem] leading-tight sm:text-[1.08rem] ${s.points > 0 ? skin.ink : skin.muted}`}>{s.region}</span>
              {mine && <span className={`rounded-full px-2 py-0.5 text-[0.62rem] font-semibold ${skin.tag}`}>Your region</span>}
              <MedalStamps s={s} />
            </span>
            <span aria-hidden="true" className={`font-sign nums text-right text-[1.05rem] leading-none ${skin.ink}`}>
              {s.points}
              <span className={`ml-1 text-[0.6rem] ${skin.muted}`}>PTS</span>
            </span>

            {/* Points as a share of the leader's, drawn still. */}
            <span aria-hidden="true" className={`col-start-2 col-end-4 block h-1.5 overflow-hidden rounded-full ${skin.track}`}>
              <span className={`block h-full rounded-full ${mine ? skin.barHighlight : skin.bar}`} style={{ width: `${Math.round(ratio * 100)}%` }} />
            </span>
            <span aria-hidden="true" className={`col-start-2 col-end-4 flex items-center gap-1.5 text-[0.75rem] ${skin.muted}`}>
              <Users size={12} className="shrink-0" />
              {plural(s.participants, 'person', 'people')} · {plural(s.events, 'event')}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

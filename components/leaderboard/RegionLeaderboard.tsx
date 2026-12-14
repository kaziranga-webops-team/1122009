'use client';

import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useInView, useReducedMotion } from 'framer-motion';
import { ArrowRight, ChevronDown, Info } from 'lucide-react';
import { RangoliMedallion } from '@/components/portal/patterns/FloorArt';
import { LEADERBOARD_CONFIG, PLACEMENT_LABEL, type LeaderboardData, type Placement, type RegionStanding } from '@/lib/events/leaderboard';
import { toRegion } from '@/lib/portal/regions';
import { Podium } from './Podium';
import { StandingsList } from './Standing';
import { SKINS, type LeaderboardSkin, type LeaderboardVariant } from './theme';
import { useLeaderboard } from './useLeaderboard';

export interface RegionLeaderboardProps {
  /** `site` for the public kz pages, `portal` for the member portal (follows dark mode). */
  variant?: LeaderboardVariant;
  /** A tenure id ("2026-2027"); the current tenure when left out. */
  tenure?: string;
  /** Smaller podium; the list shows four regions until expanded. */
  compact?: boolean;
  /** The viewer's region, marked "Your region" (portal). Free text is matched to the list. */
  highlightRegion?: string | null;
  /** Show organisers which results could not be matched to a registration. */
  showUnmatched?: boolean;
  /** Heading level id, for aria-labelledby. */
  id?: string;
  className?: string;
}

/**
 * The house cup: which region leads, from points earned at events. The top
 * three stand on temple steps; everyone else follows as a ranked list with a
 * bar for their points. Animates once when scrolled into view; static under
 * reduced motion. Data comes from /api/leaderboard (see lib/events/leaderboard.ts).
 */
export default function RegionLeaderboard({
  variant = 'site',
  tenure,
  compact = false,
  highlightRegion,
  showUnmatched = false,
  id = 'region-leaderboard',
  className = '',
}: RegionLeaderboardProps) {
  const skin = SKINS[variant];
  const { data, isLoading } = useLeaderboard(tenure);
  const reduce = Boolean(useReducedMotion());
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, margin: '0px 0px -80px 0px' });
  const [expanded, setExpanded] = useState(false);
  const mine = highlightRegion ? toRegion(highlightRegion) || undefined : undefined;

  const board = useMemo(() => {
    if (!data) return null;
    const scored = data.standings.filter((s) => s.points > 0);
    const top = scored.slice(0, 3);
    const rest = data.standings.slice(top.length);
    return { top, rest, max: data.standings[0]?.points || 0, empty: scored.length === 0 };
  }, [data]);

  const limit = compact && !expanded ? 4 : Infinity;
  const restShown = board ? board.rest.slice(0, limit) : [];

  return (
    <section ref={ref} aria-labelledby={`${id}-title`} className={`relative overflow-hidden ${skin.shell} ${className}`}>
      <div className={compact ? 'p-4 sm:p-5' : 'p-5 sm:p-8'}>
        <Header skin={skin} variant={variant} id={id} compact={compact} data={data} />

        {isLoading || !board ? (
          <Skeleton skin={skin} compact={compact} />
        ) : board.empty ? (
          <Empty skin={skin} />
        ) : (
          <div className={compact ? 'mt-5' : variant === 'portal' ? 'mt-2' : 'mt-8'}>
            {/* In the portal, the member's own region comes first: where it
                stands and how close the next place is (goal gradient). */}
            {variant === 'portal' && !compact && mine && <YourRegion standings={data!.standings} region={mine} />}
            {/* The portal's podium is the short one: three numbers do not need a screen. */}
            <Podium top={board.top} skin={skin} play={inView} reduce={reduce} compact={compact || variant === 'portal'} highlightRegion={mine} />
            {restShown.length > 0 && (
              <div className="mt-4">
                <StandingsList
                  rows={restShown}
                  start={board.top.length + 1}
                  max={board.max}
                  skin={skin}
                  play={inView}
                  reduce={reduce}
                  highlightRegion={mine}
                />
                {board.rest.length > restShown.length && (
                  <button
                    type="button"
                    onClick={() => setExpanded(true)}
                    className={`mt-2 inline-flex min-h-11 items-center gap-1.5 px-3 text-[0.85rem] font-semibold ${skin.muted} hover:underline ${skin.focus}`}
                  >
                    Show all {board.rest.length + board.top.length} regions <ChevronDown size={15} aria-hidden="true" />
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        <HowPointsWork skin={skin} />

        {showUnmatched && data && data.unmatched.length > 0 && <Unmatched skin={skin} items={data.unmatched} />}
      </div>
    </section>
  );
}

/* ─── pieces ─────────────────────────────────────────────────────────── */

const ordinal = (n: number) => {
  const t = n % 100;
  if (t >= 11 && t <= 13) return `${n}th`;
  return `${n}${({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n % 10] ?? 'th'}`;
};

/**
 * The member's region, before anything else: its place, its points, and the
 * gap to the place above, with a bar that fills as the gap closes, and the
 * one thing that closes it (take part in an event) a tap away.
 */
function YourRegion({ standings, region }: { standings: RegionStanding[]; region: string }) {
  const me = standings.find((s) => s.region === region);
  if (!me) return null;
  const above = standings.find((s) => s.rank === me.rank - 1);
  const below = standings.find((s) => s.rank === me.rank + 1);

  let line: string;
  let progress: number;
  if (me.points === 0) {
    line = `No points yet. Take part in any event to put ${region} on the board.`;
    progress = 0;
  } else if (!above) {
    const lead = below ? me.points - below.points : me.points;
    line = lead > 0 ? `${region} leads the house by ${lead} ${lead === 1 ? 'point' : 'points'}${below ? ` over ${below.region}` : ''}.` : `${region} is level at the top.`;
    progress = 1;
  } else {
    const gap = Math.max(0, above.points - me.points);
    line = gap === 0 ? `Level with ${above.region}. One more point takes ${ordinal(above.rank)}.` : `${gap} ${gap === 1 ? 'point' : 'points'} behind ${above.region} for ${ordinal(above.rank)} place.`;
    progress = above.points ? me.points / above.points : 0;
  }

  return (
    <div className="mb-6 rounded-xl border border-hairline bg-surface-sunken/60 p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <p className="font-display text-[2.6rem] font-extrabold leading-none text-ink nums">{ordinal(me.rank)}</p>
        <div className="min-w-[11rem] flex-1">
          <p className="text-[1.05rem] font-semibold text-ink">
            {region} <span className="ml-1 whitespace-nowrap rounded-full bg-[rgb(var(--gamosa))]/12 px-2 py-0.5 text-[0.75rem] font-semibold text-[rgb(var(--gamosa))]">Your region</span>
          </p>
          <p className="mt-0.5 text-[0.9rem] text-ink-muted nums">
            {me.points} {me.points === 1 ? 'point' : 'points'} · {me.participants} {me.participants === 1 ? 'person' : 'people'} took part
          </p>
        </div>
        <Link
          href="/dashboard/events"
          className="inline-flex h-11 w-full shrink-0 items-center justify-center gap-1.5 rounded-xl bg-brand px-4 sm:h-10 sm:w-auto text-[0.875rem] font-semibold text-brand-contrast transition-transform hover:-translate-y-0.5"
        >
          Earn points <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>
      <p className="mt-4 text-[0.95rem] font-medium text-ink">{line}</p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-hairline" role="img" aria-label={line}>
        <div className="h-full rounded-full bg-[rgb(var(--gamosa))]" style={{ width: `${Math.round(Math.min(1, progress) * 100)}%` }} />
      </div>
    </div>
  );
}

function Header({
  skin,
  variant,
  id,
  compact,
  data,
}: {
  skin: LeaderboardSkin;
  variant: LeaderboardVariant;
  id: string;
  compact: boolean;
  data?: LeaderboardData;
}) {
  const meta =
    data && data.totals.events > 0
      ? `${data.totals.events} ${data.totals.events === 1 ? 'event' : 'events'} · ${data.totals.participants} ${
          data.totals.participants === 1 ? 'person' : 'people'
        } took part`
      : null;
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
      <div className="min-w-0">
        {/* In the portal the page's own title already says this, so the
            board's title is for screen readers only and its intro is dropped. */}
        <h2
          id={`${id}-title`}
          className={`${variant === 'portal' && !compact ? 'sr-only' : ''} ${skin.title} leading-tight ${skin.ink} ${
            compact ? 'text-[1.35rem]' : variant === 'site' ? 'text-[clamp(1.7rem,3.4vw,2.4rem)]' : 'text-[1.6rem] sm:text-[1.85rem]'
          }`}
        >
          Which region leads the house?
        </h2>
        {!compact && variant !== 'portal' && (
          <p className={`mt-1.5 max-w-xl text-[0.95rem] ${skin.muted}`}>
            Take part in an event and your region earns a point. Place, and it earns more.
          </p>
        )}
      </div>
      {meta && <p className={`font-sign nums text-[0.78rem] uppercase tracking-[0.08em] ${skin.faint}`}>{meta}</p>}
    </header>
  );
}

function HowPointsWork({ skin }: { skin: LeaderboardSkin }) {
  const cfg = LEADERBOARD_CONFIG;
  const places = Object.entries(cfg.placements) as [Placement, number][];
  return (
    <details className={`group mt-6 rounded-lg border ${skin.details}`}>
      <summary
        className={`flex min-h-11 cursor-pointer list-none items-center gap-2 px-4 py-2.5 text-[0.88rem] font-semibold ${skin.ink} ${skin.focus} [&::-webkit-details-marker]:hidden`}
      >
        <Info size={15} aria-hidden="true" className="shrink-0" />
        How points work
        <ChevronDown size={15} aria-hidden="true" className="ml-auto transition-transform duration-200 group-open:rotate-180" />
      </summary>
      <div className={`space-y-3 px-4 pb-4 text-[0.88rem] ${skin.muted}`}>
        <ul className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
          <li className="flex justify-between gap-3">
            <span>Taking part (per person, per event)</span>
            <b className={`font-sign nums ${skin.ink}`}>+{cfg.participation}</b>
          </li>
          {places.map(([place, pts]) => (
            <li key={place} className="flex justify-between gap-3">
              <span>{PLACEMENT_LABEL[place]}</span>
              <b className={`font-sign nums ${skin.ink}`}>+{pts}</b>
            </li>
          ))}
        </ul>
        <p>
          Points go to the region on each person&rsquo;s registration. Every member of a placed team earns the placing for their own region. Only
          confirmed registrations count, once the event has happened; waitlisted and cancelled ones don&rsquo;t.
        </p>
        <p>Ties go to more wins, then more people taking part. The board updates a few minutes after results are published.</p>
      </div>
    </details>
  );
}

function Unmatched({ skin, items }: { skin: LeaderboardSkin; items: LeaderboardData['unmatched'] }) {
  const byEvent = new Map<string, string[]>();
  for (const u of items) {
    const list = byEvent.get(u.eventName) || [];
    list.push(PLACEMENT_LABEL[u.place].toLowerCase());
    byEvent.set(u.eventName, list);
  }
  return (
    <div className={`mt-3 rounded-lg border border-dashed px-4 py-3 text-[0.82rem] ${skin.hairline} ${skin.muted}`} role="note">
      <p className={`font-semibold ${skin.ink}`}>
        {items.length} {items.length === 1 ? 'result' : 'results'} earned no points: no registration matches the name.
      </p>
      <ul className="mt-1 list-disc space-y-0.5 pl-5">
        {[...byEvent].map(([event, places]) => (
          <li key={event}>
            {event}: {places.join(', ')}
          </li>
        ))}
      </ul>
      <p className="mt-1">In Results, use the name, roll number or team name the person registered with.</p>
    </div>
  );
}

function Empty({ skin }: { skin: LeaderboardSkin }) {
  return (
    <div className="relative mt-8 flex flex-col items-center py-8 text-center">
      <RangoliMedallion variant="line" size={140} className="opacity-30" />
      <p className={`font-display mt-4 text-[1.3rem] ${skin.ink}`}>No points yet — the first event decides it</p>
      <p className={`mt-1 max-w-sm text-[0.92rem] ${skin.muted}`}>Register for a house event and put your region on the board.</p>
    </div>
  );
}

function Skeleton({ skin, compact }: { skin: LeaderboardSkin; compact: boolean }) {
  const h = compact ? [74, 100, 54] : [96, 132, 70];
  return (
    <div className={`${compact ? 'mt-5' : 'mt-8'} animate-pulse`} aria-busy="true" aria-label="Loading the leaderboard">
      <div className="grid grid-cols-3 items-end gap-2 px-1 sm:gap-4 sm:px-6">
        {h.map((height, i) => (
          <div key={i} className="flex flex-col items-center gap-2">
            <div className={`h-4 w-3/4 rounded ${skin.track}`} />
            <div className={`h-6 w-1/2 rounded ${skin.track}`} />
            <div className={`w-full ${skin.track}`} style={{ height }} />
          </div>
        ))}
      </div>
      <div className={`h-2 w-full ${skin.track}`} />
      <div className="mt-6 space-y-5 px-3">
        {[0.8, 0.6, 0.45, 0.3].map((w) => (
          <div key={w} className="space-y-2">
            <div className={`h-4 w-1/3 rounded ${skin.track}`} />
            <div className={`h-2 rounded-full ${skin.track}`} style={{ width: `${w * 100}%` }} />
          </div>
        ))}
      </div>
    </div>
  );
}

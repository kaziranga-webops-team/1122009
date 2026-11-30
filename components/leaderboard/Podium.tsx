'use client';

import { motion } from 'framer-motion';
import { Crown } from '@/components/icons/animated/crown';
import { Gamosa } from '@/components/kz/Motifs';
import { RangoliMedallion } from '@/components/portal/patterns/FloorArt';
import { AnimatedNumber } from '@/components/portal/ui/AnimatedNumber';
import { ordinal, type RegionStanding } from '@/lib/leaderboard';
import { MEDAL, TEMPLE_TEETH, type LeaderboardSkin } from './theme';
import { Movement, describeStanding } from './Standing';

const SOFT = [0.22, 1, 0.36, 1] as const;

/** Step heights (px) by place: the winner's ghat stands tallest. */
const HEIGHT = { 1: 132, 2: 96, 3: 70 } as const;
const HEIGHT_COMPACT = { 1: 100, 2: 74, 3: 54 } as const;
/** Visual order 2nd · 1st · 3rd; DOM (and screen-reader) order stays 1st, 2nd, 3rd. */
const ORDER = { 1: 'col-start-2 row-start-1', 2: 'col-start-1 row-start-1', 3: 'col-start-3 row-start-1' } as const;
/** The 3rd step rises first and the winner's last: the peak lands at the end. */
const DELAY = { 1: 0.32, 2: 0.16, 3: 0.04 } as const;

interface Props {
  top: RegionStanding[];
  skin: LeaderboardSkin;
  play: boolean;
  reduce: boolean;
  compact?: boolean;
  highlightRegion?: string;
}

/**
 * The top three regions on temple steps — a ghat of three stairs standing on
 * a stage draped with a gamosa, with a rangoli laid behind the winner.
 */
export function Podium({ top, skin, play, reduce, compact, highlightRegion }: Props) {
  const heights = compact ? HEIGHT_COMPACT : HEIGHT;

  return (
    <div className="relative">
      <ol className="relative grid grid-cols-3 items-end gap-2 px-1 sm:gap-4 sm:px-6" aria-label="Top three regions">
        {top.map((s) => {
          const place = s.rank as 1 | 2 | 3;
          const medal = MEDAL[place];
          const mine = highlightRegion === s.region;
          const delay = DELAY[place];
          return (
            <li key={s.region} className={`relative flex min-w-0 flex-col items-center ${ORDER[place]}`}>
              <span className="sr-only">{describeStanding(s, mine)}</span>

              {/* The one strong pattern moment: a rangoli laid behind the winner. */}
              {place === 1 && (
                <motion.div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-0 z-0 -translate-x-1/2 -translate-y-[18%]"
                  initial={reduce ? false : { opacity: 0, rotate: -60, scale: 0.8 }}
                  animate={play || reduce ? { opacity: 0.22, rotate: 0, scale: 1 } : undefined}
                  style={reduce ? { opacity: 0.22 } : undefined}
                  transition={{ duration: 1.2, ease: SOFT, delay: delay + 0.1 }}
                >
                  <RangoliMedallion variant="festive" size={compact ? 150 : 210} petals={12} />
                </motion.div>
              )}

              <motion.div
                aria-hidden="true"
                className="relative z-[1] flex w-full flex-col items-center px-0.5 pb-2 text-center"
                initial={reduce ? false : { opacity: 0, y: 14 }}
                animate={play || reduce ? { opacity: 1, y: 0 } : undefined}
                transition={{ duration: 0.45, ease: SOFT, delay: delay + 0.35 }}
              >
                {place === 1 && (
                  <span className="mb-1.5 grid h-9 w-9 place-items-center rounded-full bg-[#1c130c] text-[#f6b51e]">
                    <Crown size={20} animateOnView animateOnViewOnce animateOnHover />
                  </span>
                )}
                {mine && <span className={`mb-1 rounded-full px-2 py-0.5 text-[0.62rem] font-semibold ${skin.tag}`}>Your region</span>}
                <span
                  className={`font-display block w-full break-words leading-tight ${skin.ink} ${
                    place === 1 ? 'text-[1.05rem] sm:text-[1.5rem]' : 'text-[0.95rem] sm:text-[1.2rem]'
                  }`}
                >
                  {s.region}
                </span>
                <span className={`font-sign nums mt-0.5 leading-none ${skin.ink} ${place === 1 ? 'text-[1.6rem] sm:text-[2.2rem]' : 'text-[1.3rem] sm:text-[1.7rem]'}`}>
                  <AnimatedNumber value={s.points} duration={1100} />
                  <span className={`ml-1 text-[0.62rem] sm:text-[0.7rem] ${skin.muted}`}>PTS</span>
                </span>
                <span className={`mt-1 flex flex-wrap items-center justify-center gap-x-1.5 text-[0.7rem] sm:text-[0.78rem] ${skin.muted}`}>
                  {s.participants} {s.participants === 1 ? 'person' : 'people'}
                  <Movement s={s} />
                </span>
              </motion.div>

              {/* The step: a cap slab, a row of temple teeth, the painted face. */}
              <motion.div
                aria-hidden="true"
                className={`relative z-[1] w-full origin-bottom ${place === 1 ? skin.offset : ''}`}
                style={{ height: heights[place] }}
                initial={reduce ? false : { scaleY: 0 }}
                animate={play || reduce ? { scaleY: 1 } : undefined}
                transition={{ duration: 0.65, ease: SOFT, delay }}
              >
                <div className="absolute -left-1 -right-1 top-0 h-2.5 sm:-left-1.5 sm:-right-1.5" style={{ background: medal.cap }} />
                <div className="absolute inset-x-0 bottom-0 top-2.5 overflow-hidden" style={{ background: medal.face }}>
                  <div className="h-[7px] w-full" style={{ backgroundImage: TEMPLE_TEETH, backgroundRepeat: 'repeat-x' }} />
                  <span className="font-sign absolute inset-x-0 top-1/2 -translate-y-[40%] text-center leading-none" style={{ color: medal.text }}>
                    <span className={place === 1 ? 'text-[2.4rem] sm:text-[3rem]' : 'text-[1.9rem] sm:text-[2.4rem]'}>{place}</span>
                    <span className="text-[0.8rem] sm:text-[0.95rem]">{ordinal(place).slice(-2).toUpperCase()}</span>
                  </span>
                  {/* two pillars, as on a temple step */}
                  <span className="absolute bottom-0 left-2 top-[7px] w-[3px] opacity-25" style={{ background: medal.text }} />
                  <span className="absolute bottom-0 right-2 top-[7px] w-[3px] opacity-25" style={{ background: medal.text }} />
                </div>
              </motion.div>
            </li>
          );
        })}
      </ol>
      {/* The stage, draped with a gamosa. */}
      <div aria-hidden="true" className={`relative z-[1] h-2 w-full ${skin.stageBase}`} />
      <Gamosa thin className="relative z-[1]" />
    </div>
  );
}

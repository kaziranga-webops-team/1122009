'use client';

import type { RefObject } from 'react';
import { motion, type MotionValue } from 'framer-motion';
import { Scissors } from 'lucide-react';
import { cn } from '@/lib/core/utils';
import { BODY, KZ, MONO, SIGN } from '@/components/portal/fx/shared';
import type { UseTear } from '@/components/portal/fx/TearButton';
import { PAPER } from './constants';
import type { Phase } from './types';

/** The cut line and the counterfoil stub the member tears off. */
export function Counterfoil({
  phase,
  stubGone,
  reduce,
  stubRef,
  bind,
  stubRotate,
  stubY,
  shortId,
}: {
  phase: Phase;
  stubGone: boolean;
  reduce: boolean;
  stubRef: RefObject<HTMLDivElement | null>;
  bind: UseTear['bind'];
  stubRotate: MotionValue<number>;
  stubY: MotionValue<number>;
  shortId: string;
}) {
  return (
    <>
      {/* cut line */}
      {!stubGone && (
        <div
          aria-hidden="true"
          className="relative flex items-center gap-2 px-3"
          style={{ background: PAPER, height: 14 }}
        >
          <Scissors className="h-3.5 w-3.5 shrink-0 -rotate-90 text-[var(--kz-ink,#1c130c)] opacity-60" />
          <span className="flex-1 border-t-2 border-dashed border-[var(--kz-ink,#1c130c)] opacity-40" />
        </div>
      )}

      {/* counterfoil stub */}
      <div className="relative">
        <motion.div
          animate={stubGone ? { y: 420, rotate: -34, opacity: 0 } : { y: 0, rotate: 0, opacity: 1 }}
          transition={stubGone ? { duration: reduce ? 0 : 0.9, ease: [0.55, 0, 1, 0.45] } : { duration: 0 }}
          style={{ transformOrigin: '100% 0%' }}
          className={cn(stubGone && 'pointer-events-none absolute inset-x-0 top-0')}
        >
          <motion.div
            ref={stubRef}
            role="button"
            tabIndex={phase === 'ready' ? 0 : -1}
            aria-label="Tear off the counterfoil"
            aria-disabled={phase !== 'ready' || undefined}
            {...bind}
            className={cn(
              'relative flex touch-none items-center justify-between gap-3 px-6 py-3 text-[var(--kz-ink,#1c130c)] outline-none',
              'focus-visible:ring-2 focus-visible:ring-[var(--kz-marigold,#f6b51e)] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent',
              phase === 'ready' && 'cursor-grab active:cursor-grabbing'
            )}
            style={{
              background: PAPER,
              rotate: stubRotate,
              y: stubY,
              transformOrigin: '100% 0%',
              boxShadow: '3px 3px 0 rgb(28 19 12 / 0.6)',
            }}
          >
            <span>
              <span className={cn(SIGN, 'block text-[0.6rem] opacity-60')}>Counterfoil</span>
              <span className={cn(MONO, 'block text-[0.82rem]')}>{shortId}</span>
            </span>
            <span className={cn(SIGN, 'text-right text-[0.64rem]')} style={{ color: KZ.red }}>
              {phase === 'ready' ? (
                <>
                  Tear here
                  <span className={cn(BODY, 'block normal-case tracking-normal opacity-70 text-[0.7rem] text-[var(--kz-ink,#1c130c)]')}>
                    drag down or press Enter
                  </span>
                </>
              ) : (
                'Printing…'
              )}
            </span>
          </motion.div>
        </motion.div>
      </div>
    </>
  );
}

'use client';

/**
 * <PageFlip> — a bahi-khata ledger (after KokonutUI page-flip, MIT): red cloth
 * binding with a tied cord down the spine, cream pages ruled in red, "॥ शुभ लाभ ॥"
 * at the head of the first page as merchants write it. Pages turn around the
 * spine in 3D (transform + opacity only).
 *
 * Turn with the brass buttons, a sideways swipe / drag, or ← → when focused.
 * Reduced motion: pages cross-fade instead of turning.
 *
 * Load it lazily where used (next/dynamic, ssr:false).
 */

import React, { useCallback, useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, type PanInfo } from 'framer-motion';
import { ChevronLeft } from '@/components/icons/animated/chevron-left';
import { ChevronRight } from '@/components/icons/animated/chevron-right';
import { cn } from '@/lib/core/utils';
import { BODY, SIGN, useReducedMotionFlag } from './shared';

export interface PageFlipProps {
  pages: ReactNode[];
  /** Controlled page index. */
  page?: number;
  defaultPage?: number;
  onPageChange?: (page: number) => void;
  /** Written at the head of the first page. null hides it. */
  blessing?: string | null;
  /** Ledger title on the cloth cover strip (screen readers + spine label). */
  label?: string;
  /** Tailwind min-height for the page area. */
  pageClassName?: string;
  className?: string;
}

const PAPER = '#fbf3df';
const RULES: React.CSSProperties = {
  backgroundColor: PAPER,
  backgroundImage: [
    // two red margin rules, like a bahi-khata
    'linear-gradient(90deg, transparent 30px, rgb(200 16 46 / 0.55) 30px 31.5px, transparent 31.5px 35px, rgb(200 16 46 / 0.55) 35px 36.5px, transparent 36.5px)',
    // faint ledger lines
    'repeating-linear-gradient(180deg, transparent 0 27px, rgb(94 74 53 / 0.16) 27px 28px)',
  ].join(','),
};

function Leaf({ children, index, total, blessing }: { children: ReactNode; index: number; total: number; blessing?: string | null }) {
  return (
    <div className="absolute inset-0 flex flex-col overflow-hidden text-[var(--kz-ink,#1c130c)]" style={RULES}>
      <div className="flex-1 overflow-y-auto py-5 pl-12 pr-5">
        {index === 0 && blessing && (
          <p className={cn(BODY, 'mb-3 text-center text-[1rem] font-semibold')} style={{ color: 'var(--kz-red,#c8102e)' }} lang="hi">
            {blessing}
          </p>
        )}
        <div className={cn(BODY, 'text-[0.92rem] leading-[28px]')}>{children}</div>
      </div>
      <p className={cn(SIGN, 'pb-2 pr-4 text-right text-[0.6rem] opacity-60')}>
        Page {index + 1} / {total}
      </p>
    </div>
  );
}

export function PageFlip({
  pages,
  page: pageProp,
  defaultPage = 0,
  onPageChange,
  blessing = '॥ शुभ लाभ ॥',
  label = 'Ledger',
  pageClassName = 'min-h-[22rem]',
  className,
}: PageFlipProps) {
  const reduce = useReducedMotionFlag();
  const [inner, setInner] = useState(defaultPage);
  const page = pageProp ?? inner;
  const total = pages.length;
  const [turn, setTurn] = useState<{ from: number; to: number; dir: 1 | -1 } | null>(null);

  const goTo = useCallback(
    (to: number) => {
      if (to < 0 || to >= total || to === page || turn) return;
      setTurn({ from: page, to, dir: to > page ? 1 : -1 });
      if (pageProp === undefined) setInner(to);
      onPageChange?.(to);
    },
    [total, page, turn, pageProp, onPageChange]
  );

  // Reduced motion: no turning leaf.
  useEffect(() => {
    if (turn && reduce) setTurn(null);
  }, [turn, reduce]);

  const onPanEnd = (_: unknown, info: PanInfo) => {
    if (Math.abs(info.offset.x) < Math.abs(info.offset.y)) return;
    if (info.offset.x < -40 || info.velocity.x < -400) goTo(page + 1);
    else if (info.offset.x > 40 || info.velocity.x > 400) goTo(page - 1);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      goTo(page + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goTo(page - 1);
    }
  };

  // Forward: the old page lifts off the spine and turns away, revealing the new one.
  // Backward: the new page turns back in over the old one.
  const under = turn ? (turn.dir === 1 ? turn.to : turn.from) : page;
  const leafIndex = turn ? (turn.dir === 1 ? turn.from : turn.to) : null;

  const btn =
    'grid h-11 w-11 place-items-center rounded-full text-[var(--kz-ink,#1c130c)] transition-[transform,opacity] duration-150 active:scale-95 disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--brand))]';

  return (
    <div className={cn('w-full', className)}>
      <div
        role="group"
        aria-roledescription="ledger"
        aria-label={`${label}, page ${page + 1} of ${total}`}
        tabIndex={0}
        onKeyDown={onKeyDown}
        className="relative flex rounded-[6px] outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--brand))] focus-visible:ring-offset-2 focus-visible:ring-offset-[rgb(var(--surface))]"
        style={{ boxShadow: '0 18px 36px -20px rgb(28 19 12 / 0.55)' }}
      >
        {/* red cloth binding */}
        <div
          aria-hidden="true"
          className="relative w-6 shrink-0 rounded-l-[6px]"
          style={{
            background: 'var(--kz-red,#c8102e)',
            backgroundImage:
              'repeating-linear-gradient(45deg, rgb(0 0 0 / 0.08) 0 1px, transparent 1px 3px), repeating-linear-gradient(-45deg, rgb(255 255 255 / 0.06) 0 1px, transparent 1px 3px), linear-gradient(90deg, rgb(0 0 0 / 0.25), transparent 40%, rgb(0 0 0 / 0.2))',
          }}
        >
          <span className="absolute inset-y-2 left-1/2 border-l border-dashed border-[var(--kz-marigold,#f6b51e)] opacity-70" />
          {/* the cord tied round the ledger */}
          <span className="absolute left-0 right-[-6px] top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-[var(--kz-marigold,#f6b51e)]" />
          <span className="absolute -right-1.5 top-1/2 h-3 w-3 -translate-y-1/2 rounded-full border-2 border-[var(--kz-marigold,#f6b51e)] bg-[var(--kz-red,#c8102e)]" />
        </div>

        <motion.div
          onPanEnd={onPanEnd}
          className={cn('relative flex-1 overflow-hidden rounded-r-[6px]', pageClassName)}
          style={{ perspective: 1600, touchAction: 'pan-y' }}
        >
          {/* page edges peeking on the right */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-1 right-0 z-10 w-1.5"
            style={{ backgroundImage: 'repeating-linear-gradient(90deg, rgb(94 74 53 / 0.25) 0 1px, transparent 1px 2px)' }}
          />

          {reduce ? (
            <AnimatePresence initial={false} mode="popLayout">
              <motion.div key={page} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
                <Leaf index={page} total={total} blessing={blessing}>
                  {pages[page]}
                </Leaf>
              </motion.div>
            </AnimatePresence>
          ) : (
            <>
              <Leaf index={under} total={total} blessing={blessing}>
                {pages[under]}
              </Leaf>
              {turn && leafIndex !== null && (
                <motion.div
                  key={`${turn.from}-${turn.to}`}
                  className="absolute inset-0"
                  style={{ transformOrigin: '0% 50%', backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
                  initial={{ rotateY: turn.dir === 1 ? 0 : -95 }}
                  animate={{ rotateY: turn.dir === 1 ? -95 : 0 }}
                  transition={{ duration: 0.55, ease: [0.45, 0.05, 0.25, 1] }}
                  onAnimationComplete={() => setTurn(null)}
                >
                  <Leaf index={leafIndex} total={total} blessing={blessing}>
                    {pages[leafIndex]}
                  </Leaf>
                  {/* the shadow in the curl */}
                  <motion.span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{ background: 'linear-gradient(90deg, rgb(28 19 12 / 0.35), transparent 60%)' }}
                    initial={{ opacity: turn.dir === 1 ? 0 : 1 }}
                    animate={{ opacity: turn.dir === 1 ? 1 : 0 }}
                    transition={{ duration: 0.55 }}
                  />
                </motion.div>
              )}
            </>
          )}
        </motion.div>
      </div>

      <div className="mt-3 flex items-center justify-center gap-4">
        <button
          type="button"
          className={btn}
          style={{ background: 'var(--kz-brass-light,#e3a936)' }}
          onClick={() => goTo(page - 1)}
          disabled={page === 0}
          aria-label="Previous page"
        >
          <ChevronLeft size={20} animateOnHover aria-hidden />
        </button>
        <span className={cn(SIGN, 'min-w-[5rem] text-center text-[0.7rem] text-ink-muted tabular-nums')} aria-live="polite">
          {page + 1} / {total}
        </span>
        <button
          type="button"
          className={btn}
          style={{ background: 'var(--kz-brass-light,#e3a936)' }}
          onClick={() => goTo(page + 1)}
          disabled={page >= total - 1}
          aria-label="Next page"
        >
          <ChevronRight size={20} animateOnHover aria-hidden />
        </button>
      </div>
    </div>
  );
}

export default PageFlip;

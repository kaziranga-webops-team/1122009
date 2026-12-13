'use client';

/**
 * SlideToConfirm: drag the brass knob along a mekhela-trimmed track.
 *
 * After KokonutUI slide-to-confirm (MIT), without cva / radix. Only
 * transform / opacity animate. Reduced motion respected.
 */

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { animate, motion, useMotionValue, useTransform } from 'framer-motion';
import { Check } from '@/components/icons/animated/check';
import { ArrowRight } from '@/components/icons/animated/arrow-right';
import { cn } from '@/lib/core/utils';
import { SIGN, cutCorners, haptic, useReducedMotionFlag } from '../shared';
import { BUTTON_TONE, type FxButtonTone } from '@/components/portal/fx/ornament/constants';

export interface SlideToConfirmProps {
  label?: ReactNode;
  confirmedLabel?: ReactNode;
  onConfirm: () => void;
  tone?: FxButtonTone;
  disabled?: boolean;
  resetAfter?: number;
  className?: string;
}

const KNOB = 52;

export function SlideToConfirm({
  label = 'Slide to confirm',
  confirmedLabel = 'Confirmed',
  onConfirm,
  tone = 'forest',
  disabled,
  resetAfter = 0,
  className,
}: SlideToConfirmProps) {
  const reduce = useReducedMotionFlag();
  const trackRef = useRef<HTMLDivElement>(null);
  const [max, setMax] = useState(240);
  const [done, setDone] = useState(false);
  const x = useMotionValue(0);
  const labelOpacity = useTransform(x, [0, max * 0.6], [1, 0]);
  const fillScale = useTransform(x, (v) => (v + KNOB) / (max + KNOB));
  const t = BUTTON_TONE[tone];

  useLayoutEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const measure = () => setMax(Math.max(el.clientWidth - KNOB - 8, 40));
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);

  const complete = useCallback(() => {
    if (done) return;
    setDone(true);
    haptic(18);
    animate(x, max, { duration: reduce ? 0 : 0.15 });
    onConfirm();
  }, [done, max, onConfirm, reduce, x]);

  useEffect(() => {
    if (!done || !resetAfter) return;
    const id = window.setTimeout(() => {
      setDone(false);
      animate(x, 0, { duration: reduce ? 0 : 0.3 });
    }, resetAfter);
    return () => window.clearTimeout(id);
  }, [done, resetAfter, reduce, x]);

  return (
    <div
      ref={trackRef}
      className={cn(
        'relative h-[60px] w-full max-w-sm select-none overflow-hidden rounded-[10px] border border-hairline bg-surface-sunken p-1',
        disabled && 'opacity-50',
        className
      )}
    >
      {/* mekhela-style temple teeth along the track edges */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[6px] opacity-40"
        style={{ backgroundImage: 'linear-gradient(135deg, var(--kz-brass,#9c5d14) 25%, transparent 25%), linear-gradient(225deg, var(--kz-brass,#9c5d14) 25%, transparent 25%)', backgroundSize: '10px 10px' }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[6px] opacity-40"
        style={{ backgroundImage: 'linear-gradient(45deg, var(--kz-brass,#9c5d14) 25%, transparent 25%), linear-gradient(-45deg, var(--kz-brass,#9c5d14) 25%, transparent 25%)', backgroundSize: '10px 10px', backgroundPosition: '0 4px' }}
      />
      <motion.span
        aria-hidden="true"
        className="absolute inset-1 origin-left rounded-[7px]"
        style={{ scaleX: fillScale, background: t.bg, opacity: 0.9 }}
      />
      <motion.span
        aria-hidden="true"
        className={cn(SIGN, 'pointer-events-none absolute inset-0 grid place-items-center pl-12 text-[0.74rem] text-ink-muted')}
        style={{ opacity: done ? 0 : labelOpacity }}
      >
        {label}
      </motion.span>
      {done && (
        <span className={cn(SIGN, 'absolute inset-0 grid place-items-center text-[0.78rem]')} style={{ color: t.fg }} aria-live="polite">
          <span className="inline-flex items-center gap-2">
            <Check size={16} animate aria-hidden /> {confirmedLabel}
          </span>
        </span>
      )}
      <motion.button
        type="button"
        disabled={disabled || done}
        aria-label={typeof label === 'string' ? `${label}. Press Enter to confirm.` : 'Confirm'}
        drag={disabled || done || reduce ? false : 'x'}
        dragConstraints={{ left: 0, right: max }}
        dragElastic={0.04}
        dragMomentum={false}
        onDragEnd={() => {
          if (x.get() >= max * 0.88) complete();
          else animate(x, 0, { type: 'spring', stiffness: 500, damping: 32 });
        }}
        onClick={() => {
          if (reduce && !done) complete();
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            complete();
          } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            const next = Math.min(x.get() + max / 4, max);
            animate(x, next, { duration: 0.12 });
            if (next >= max) complete();
          } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            animate(x, Math.max(x.get() - max / 4, 0), { duration: 0.12 });
          }
        }}
        style={{
          x,
          width: KNOB,
          clipPath: cutCorners(8),
          background: 'linear-gradient(180deg, var(--kz-brass-light,#e3a936), var(--kz-brass,#9c5d14))',
        }}
        className="relative z-10 grid h-full cursor-grab place-items-center text-[var(--kz-ink,#1c130c)] outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--brand))] active:cursor-grabbing"
      >
        <span aria-hidden="true" className="absolute inset-[3px] border border-current opacity-30" style={{ clipPath: cutCorners(6) }} />
        {done ? <Check size={20} aria-hidden /> : <ArrowRight size={20} animateOnHover aria-hidden />}
      </motion.button>
    </div>
  );
}

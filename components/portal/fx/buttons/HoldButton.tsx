'use client';

/**
 * HoldButton: press and hold to confirm (destructive / weighty actions).
 *
 * After KokonutUI hold-button (MIT), without cva / radix: inline tone map,
 * plain <button>. Only transform / opacity animate.
 */

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { animate, motion, useMotionValue } from 'framer-motion';
import { Check } from '@/components/icons/animated/check';
import { cn } from '@/lib/core/utils';
import { haptic } from '../shared';
import { BUTTON_TONE, type FxButtonTone } from '@/components/portal/fx/ornament/constants';
import { svgUrl } from '@/components/portal/fx/ornament/utils';
import { BASE } from './constants';
import { boardStyle } from './utils';
import { Pinstripe } from './Pinstripe';

export interface HoldButtonProps {
  children: ReactNode;
  holdingLabel?: ReactNode;
  confirmedLabel?: ReactNode;
  /** ms to hold. */
  duration?: number;
  onConfirm: () => void;
  tone?: FxButtonTone;
  icon?: ReactNode;
  disabled?: boolean;
  /** Back to idle after this many ms (0 = stay confirmed). */
  resetAfter?: number;
  className?: string;
}

const DOT_TEXTURE = svgUrl(
  `<svg xmlns='http://www.w3.org/2000/svg' width='8' height='8'><circle cx='4' cy='4' r='1' fill='#fff' fill-opacity='0.35'/></svg>`
);

export function HoldButton({
  children,
  holdingLabel = 'Keep holding…',
  confirmedLabel = 'Done',
  duration = 1200,
  onConfirm,
  tone = 'red',
  icon,
  disabled,
  resetAfter = 1800,
  className,
}: HoldButtonProps) {
  const progress = useMotionValue(0);
  const [state, setState] = useState<'idle' | 'holding' | 'done'>('idle');
  const run = useRef<ReturnType<typeof animate> | null>(null);
  const t = BUTTON_TONE[tone];

  const start = () => {
    if (disabled || state === 'done') return;
    setState('holding');
    haptic(6);
    run.current?.stop();
    run.current = animate(progress, 1, {
      duration: (duration / 1000) * (1 - progress.get()),
      ease: 'linear',
      onComplete: () => {
        setState('done');
        haptic(20);
        onConfirm();
      },
    });
  };

  const stop = () => {
    if (state !== 'holding') return;
    run.current?.stop();
    setState('idle');
    run.current = animate(progress, 0, { duration: 0.25, ease: 'easeOut' });
  };

  useEffect(() => {
    if (state !== 'done' || !resetAfter) return;
    const id = window.setTimeout(() => {
      progress.set(0);
      setState('idle');
    }, resetAfter);
    return () => window.clearTimeout(id);
  }, [state, resetAfter, progress]);

  useEffect(() => () => run.current?.stop(), []);

  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={typeof children === 'string' ? `${children} (press and hold)` : undefined}
      aria-live="polite"
      className={cn(BASE, 'touch-none', className)}
      style={boardStyle(tone)}
      onPointerDown={(e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        start();
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          e.preventDefault();
          start();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') stop();
      }}
      onBlur={stop}
    >
      {/* dark wash + marigold thread filling left → right */}
      <motion.span
        aria-hidden="true"
        className="absolute inset-0 origin-left"
        style={{ scaleX: progress, background: 'rgb(0 0 0 / 0.22)', backgroundImage: DOT_TEXTURE }}
      />
      <motion.span
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-1 origin-left"
        style={{ scaleX: progress, background: t.fill }}
      />
      <Pinstripe />
      <span className="relative inline-flex items-center gap-2">
        {state === 'done' ? <Check size={16} animate aria-hidden /> : icon}
        {state === 'done' ? confirmedLabel : state === 'holding' ? holdingLabel : children}
      </span>
    </button>
  );
}

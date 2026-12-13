'use client';

import { useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '@/lib/core/utils';
import { CONFETTI, useReducedMotionFlag } from '@/components/portal/fx/shared';

/* ─── Paper bits / petals ────────────────────────────────────────────── */

interface Bit {
  id: number;
  x: number;
  y: number;
  r: number;
  w: number;
  h: number;
  color: string;
  delay: number;
  petal: boolean;
}

function makeBits(seed: number, count: number, spread: number, petals: boolean, colors: string[]): Bit[] {
  let s = seed * 9301 + 49297;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  return Array.from({ length: count }, (_, i) => {
    const a = rand() * Math.PI * 2;
    const dist = spread * (0.45 + rand() * 0.75);
    return {
      id: i,
      x: Math.cos(a) * dist,
      y: Math.sin(a) * dist * 0.75 - spread * 0.25,
      r: (rand() - 0.5) * 540,
      w: petals ? 7 + rand() * 4 : 4 + rand() * 5,
      h: petals ? 10 + rand() * 5 : 3 + rand() * 4,
      color: colors[Math.floor(rand() * colors.length)],
      delay: rand() * 0.06,
      petal: petals,
    };
  });
}

/**
 * Bursts of paper bits (or marigold petals) from the element's centre each
 * time `burstKey` changes to a new truthy value. Absolutely positioned: put
 * it inside a `relative` parent. Nothing renders under reduced motion.
 */
export function PaperBurst({
  burstKey,
  count = 18,
  spread = 70,
  petals = false,
  colors,
  className,
}: {
  burstKey: number | string | null | undefined;
  count?: number;
  spread?: number;
  /** Marigold petals instead of paper squares. */
  petals?: boolean;
  colors?: string[];
  className?: string;
}) {
  const reduce = useReducedMotionFlag();
  const palette = colors ?? (petals ? ['#f6b51e', '#f39c12', '#e8710a', '#c8102e', '#f2c66b'] : CONFETTI);
  const seed = typeof burstKey === 'number' ? burstKey : String(burstKey ?? '').length + 7;
  const bits = useMemo(() => makeBits(seed, count, spread, petals, palette), [seed, count, spread, petals, palette]);
  if (reduce) return null;
  return (
    <span aria-hidden="true" className={cn('pointer-events-none absolute left-1/2 top-1/2 z-20', className)}>
      <AnimatePresence>
        {burstKey ? (
          <span key={String(burstKey)} className="absolute">
            {bits.map((b) => (
              <motion.span
                key={b.id}
                className="absolute block"
                style={{
                  width: b.w,
                  height: b.h,
                  marginLeft: -b.w / 2,
                  marginTop: -b.h / 2,
                  background: b.color,
                  borderRadius: b.petal ? '80% 0 80% 0' : 1,
                }}
                initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 0.6 }}
                animate={{
                  x: [0, b.x, b.x * 1.1],
                  y: [0, b.y, b.y + spread * 0.9],
                  opacity: [1, 1, 0],
                  rotate: b.r,
                  scale: 1,
                }}
                transition={{ duration: 0.95, delay: b.delay, ease: [0.2, 0.7, 0.4, 1], times: [0, 0.45, 1] }}
              />
            ))}
          </span>
        ) : null}
      </AnimatePresence>
    </span>
  );
}

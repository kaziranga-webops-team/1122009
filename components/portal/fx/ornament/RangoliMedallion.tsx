'use client';

import { useMemo, type CSSProperties } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/core/utils';
import { useReducedMotionFlag } from '@/components/portal/fx/shared';
import { petal } from './utils';

/**
 * A full rangoli rosette. Colours default to marigold / gamosa red / forest;
 * pass `mono` to draw it in currentColor only.
 */
export function RangoliMedallion({
  size = 160,
  petals = 12,
  mono = false,
  spin = false,
  className,
  style,
}: {
  size?: number;
  petals?: number;
  mono?: boolean;
  /** Slow rotation (off under reduced motion). */
  spin?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const reduce = useReducedMotionFlag();
  const art = useMemo(() => {
    const outer: string[] = [];
    const inner: string[] = [];
    const tips: [number, number][] = [];
    for (let i = 0; i < petals; i++) {
      const a = (i / petals) * Math.PI * 2;
      outer.push(petal(50, 50, a, 22, 44, 7.5));
      inner.push(petal(50, 50, a + Math.PI / petals, 13, 27, 4));
      tips.push([+(50 + Math.cos(a) * 47.5).toFixed(2), +(50 + Math.sin(a) * 47.5).toFixed(2)]);
    }
    return { outer: outer.join(''), inner: inner.join(''), tips };
  }, [petals]);
  const c1 = mono ? 'currentColor' : 'var(--kz-marigold, #f6b51e)';
  const c2 = mono ? 'currentColor' : 'var(--kz-red, #c8102e)';
  const c3 = mono ? 'currentColor' : 'var(--kz-green, #0f5e48)';
  return (
    <motion.svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={cn('pointer-events-none', className)}
      style={style}
      animate={spin && !reduce ? { rotate: 360 } : undefined}
      transition={spin && !reduce ? { duration: 60, ease: 'linear', repeat: Infinity } : undefined}
    >
      <path d={art.outer} fill={c1} fillOpacity={mono ? 0.25 : 0.9} stroke={c2} strokeWidth="0.8" />
      <path d={art.inner} fill={c2} fillOpacity={mono ? 0.45 : 0.9} />
      <circle cx="50" cy="50" r="12" fill="none" stroke={c3} strokeWidth="1.4" />
      <circle cx="50" cy="50" r="8" fill={c3} fillOpacity={mono ? 0.5 : 1} />
      <circle cx="50" cy="50" r="3.2" fill={c1} />
      {art.tips.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="1.6" fill={c2} />
      ))}
    </motion.svg>
  );
}

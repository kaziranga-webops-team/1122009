'use client';

import { useMemo, type CSSProperties } from 'react';
import { cn } from '@/lib/core/utils';
import { petal } from './utils';

/* ─── Alpana ─────────────────────────────────────────────────────────── */

type Corner = 'tl' | 'tr' | 'bl' | 'br';
const CORNER_ROT: Record<Corner, string> = {
  tl: 'none',
  tr: 'scaleX(-1)',
  bl: 'scaleY(-1)',
  br: 'scale(-1, -1)',
};

/**
 * A quarter alpana drawn from the corner: rings, lotus petals and a row of
 * kolam dots. Colour = currentColor (set text-* on it).
 */
export function AlpanaCorner({
  corner = 'tl',
  size = 72,
  className,
  style,
}: {
  corner?: Corner;
  size?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const d = useMemo(() => {
    const petals: string[] = [];
    for (let i = 0; i <= 5; i++) {
      const a = (i / 5) * (Math.PI / 2);
      petals.push(petal(0, 0, a, 21, 38, 6));
    }
    const small: string[] = [];
    for (let i = 0; i < 5; i++) {
      const a = ((i + 0.5) / 5) * (Math.PI / 2);
      small.push(petal(0, 0, a, 24, 32, 3));
    }
    const dots: [number, number][] = [];
    for (let i = 0; i <= 8; i++) {
      const a = (i / 8) * (Math.PI / 2);
      dots.push([+(Math.cos(a) * 46).toFixed(2), +(Math.sin(a) * 46).toFixed(2)]);
    }
    return { petals: petals.join(''), small: small.join(''), dots };
  }, []);
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={cn('pointer-events-none', className)}
      style={{ transform: CORNER_ROT[corner], ...style }}
    >
      <g fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
        <path d="M0 9a9 9 0 0 1 9 -9" transform="translate(0 0)" />
        <path d="M0 15A15 15 0 0 0 15 0" />
        <path d="M0 19A19 19 0 0 0 19 0" strokeDasharray="1.5 2.5" />
        <path d={d.petals} />
        <path d="M0 52A52 52 0 0 0 52 0" strokeDasharray="0.1 4" strokeWidth="2" />
      </g>
      <path d={d.small} fill="currentColor" opacity="0.55" />
      <circle cx="0" cy="0" r="5" fill="currentColor" />
      {d.dots.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 2 ? 1.1 : 1.8} fill="currentColor" />
      ))}
    </svg>
  );
}

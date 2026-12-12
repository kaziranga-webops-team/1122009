import type { CSSProperties } from 'react';
import { cn } from '@/lib/core/utils';
import { KZ, INK, toneColor, type Tone } from './palette';

/*
 * Floor art: alpana (Bengal/Assam rice paste), kolam (Tamil dot-grid
 * threading) and rangoli medallions. Line ornament inks itself from the
 * portal tokens (--ornament: gamosa red by day, marigold at night).
 */

type Corner = 'tl' | 'tr' | 'bl' | 'br';

const FLIP: Record<Corner, string | undefined> = {
  tl: undefined,
  tr: 'translate(64 0) scale(-1 1)',
  bl: 'translate(0 64) scale(1 -1)',
  br: 'translate(64 64) scale(-1 -1)',
};

const POS: Record<Corner, string> = {
  tl: 'top-0 left-0',
  tr: 'top-0 right-0',
  bl: 'bottom-0 left-0',
  br: 'bottom-0 right-0',
};

interface CornerProps {
  corner?: Corner;
  size?: number;
  tone?: Tone;
  className?: string;
  style?: CSSProperties;
}

const PETALS = [0, 45, 90, 135, 180, 225, 270, 315];

/**
 * An alpana corner: a rounded frame rule, a rice-paste rosette in the angle,
 * scroll waves along both arms ending in a dot. Drawn for the top-left
 * corner; `corner` mirrors it.
 */
export function AlpanaCorner({ corner = 'tl', size = 40, tone = 'ornament', className, style }: CornerProps) {
  const c = toneColor(tone);
  return (
    <svg aria-hidden="true" viewBox="0 0 64 64" width={size} height={size} className={cn('shrink-0', className)} style={style}>
      <g transform={FLIP[corner]}>
        <g fill="none" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" style={{ stroke: c }}>
          <path d="M2 62V8Q2 2 8 2H62" />
          <path d="M27 9Q31 4 35 9T43 9T51 9" />
          <path d="M9 27Q4 31 9 35T9 43T9 51" />
          {PETALS.map((a) => (
            <path key={a} transform={`rotate(${a} 16 16)`} d="M16 11.5Q19 7.5 16 3.5Q13 7.5 16 11.5Z" />
          ))}
        </g>
        <g style={{ fill: c }}>
          <circle cx="16" cy="16" r="2.6" />
          <circle cx="57" cy="9" r="1.6" />
          <circle cx="9" cy="57" r="1.6" />
          <circle cx="28" cy="28" r="1.5" />
        </g>
      </g>
    </svg>
  );
}

/* Kolam: a triangle of pulli dots in the corner with lens loops threaded
   between them and a sweeping outer line, the way it is drawn freehand. */
const KOLAM_DOTS = [
  [10, 10], [24, 10], [38, 10], [52, 10],
  [10, 24], [24, 24], [38, 24],
  [10, 38], [24, 38],
  [10, 52],
];

export function KolamCorner({ corner = 'tl', size = 40, tone = 'ornament', className, style }: CornerProps) {
  const c = toneColor(tone);
  return (
    <svg aria-hidden="true" viewBox="0 0 64 64" width={size} height={size} className={cn('shrink-0', className)} style={style}>
      <g transform={FLIP[corner]}>
        <g fill="none" strokeWidth={1.3} strokeLinecap="round" style={{ stroke: c }}>
          {/* lenses threading each dot to its diagonal neighbour */}
          <path d="M10 10Q24 10 24 24Q10 24 10 10Z" />
          <path d="M24 10Q38 10 38 24Q24 24 24 10Z" />
          <path d="M10 24Q24 24 24 38Q10 38 10 24Z" />
          <path d="M38 10Q52 10 52 24" />
          <path d="M10 38Q10 52 24 52" />
          <path d="M24 24Q38 24 38 38Q24 38 24 24Z" opacity={0.6} />
          {/* the outer sweep */}
          <path d="M3 61V17Q3 3 17 3H61" />
        </g>
        <g style={{ fill: c }}>
          {KOLAM_DOTS.map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r={1.6} />
          ))}
        </g>
      </g>
    </svg>
  );
}

/**
 * Corner ornaments for a box: renders 2 (diagonal) or 4 corners, absolutely
 * positioned. The parent needs `relative`. Put it FIRST inside the parent
 * and give the parent `isolate`, it sits behind content (z -1).
 */
export function CornerOrnaments({
  kind = 'alpana',
  corners = 2,
  size = 28,
  inset = 6,
  tone = 'ornament',
  opacity = 0.6,
  className,
}: {
  kind?: 'alpana' | 'kolam';
  corners?: 2 | 4;
  size?: number;
  inset?: number;
  tone?: Tone;
  opacity?: number;
  className?: string;
}) {
  const list: Corner[] = corners === 4 ? ['tl', 'tr', 'bl', 'br'] : ['tl', 'br'];
  const C = kind === 'kolam' ? KolamCorner : AlpanaCorner;
  return (
    <span aria-hidden="true" className={cn('pointer-events-none absolute -z-10', className)} style={{ inset, opacity }}>
      {list.map((k) => (
        <C key={k} corner={k} size={size} tone={tone} className={cn('absolute', POS[k])} />
      ))}
    </span>
  );
}

/* ─── Rangoli medallion ─── */

const R = 100; // centre of the 200 viewBox

/** A petal pointing up from radius r1 to r2, `w` wide, centred on (100,100). */
const petal = (r1: number, r2: number, w: number) => {
  const y1 = R - r1;
  const y2 = R - r2;
  const h = r2 - r1;
  return `M${R} ${y1}C${R + w} ${y1 - h * 0.3} ${R + w * 0.8} ${y2 + h * 0.25} ${R} ${y2}C${R - w * 0.8} ${y2 + h * 0.25} ${R - w} ${y1 - h * 0.3} ${R} ${y1}Z`;
};

const ring = (n: number) => Array.from({ length: n }, (_, i) => (i * 360) / n);

/**
 * A radial rangoli: dot ring, scalloped petals, a lotus of big and small
 * petals and a forest/cream heart.
 *
 *   variant 'festive'  full colour (marigold, rani, gamosa, forest) — for an
 *                      empty state or a celebratory moment
 *           'line'     single-colour line drawing in --ornament, for behind
 *                      headings, stats and avatars (pair with low opacity)
 *   spin              slowly turns (90s). One per screen at most; stops under
 *                      reduced motion.
 */
export function RangoliMedallion({
  size = 160,
  variant = 'line',
  tone = 'ornament',
  petals = 12,
  spin = false,
  className,
  style,
}: {
  size?: number | string;
  variant?: 'festive' | 'line';
  tone?: Tone;
  petals?: 8 | 12 | 16;
  spin?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const big = ring(petals);
  const small = big.map((a) => a + 180 / petals);
  const scallops = ring(petals * 2);
  const dots = ring(petals * 3);

  if (variant === 'line') {
    const c = toneColor(tone);
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 200 200"
        width={size}
        height={size}
        className={cn('shrink-0', spin && 'ed-spin-slow', className)}
        style={style}
      >
        <g fill="none" strokeWidth={1.4} strokeLinejoin="round" style={{ stroke: c }}>
          <circle cx={R} cy={R} r={86} />
          <circle cx={R} cy={R} r={74} strokeDasharray="2 4" />
          {scallops.map((a) => (
            <path key={`s${a}`} transform={`rotate(${a} ${R} ${R})`} d={petal(74, 86, 5)} />
          ))}
          {big.map((a) => (
            <path key={`b${a}`} transform={`rotate(${a} ${R} ${R})`} d={petal(26, 68, 13)} />
          ))}
          {big.map((a) => (
            <path key={`v${a}`} transform={`rotate(${a} ${R} ${R})`} d={`M${R} ${R - 32}V${R - 58}`} />
          ))}
          {small.map((a) => (
            <path key={`m${a}`} transform={`rotate(${a} ${R} ${R})`} d={petal(26, 50, 7)} />
          ))}
          <circle cx={R} cy={R} r={22} />
          <circle cx={R} cy={R} r={14} />
        </g>
        <g style={{ fill: c }}>
          {dots.map((a) => (
            <circle key={`d${a}`} transform={`rotate(${a} ${R} ${R})`} cx={R} cy={R - 94} r={1.8} />
          ))}
          <circle cx={R} cy={R} r={6} />
        </g>
      </svg>
    );
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 200 200"
      width={size}
      height={size}
      className={cn('shrink-0', spin && 'ed-spin-slow', className)}
      style={style}
    >
      {dots.map((a, i) => (
        <circle key={`d${a}`} transform={`rotate(${a} ${R} ${R})`} cx={R} cy={R - 94} r={2.2} fill={i % 3 === 0 ? KZ.rani : KZ.marigold} />
      ))}
      {scallops.map((a, i) => (
        <path key={`s${a}`} transform={`rotate(${a} ${R} ${R})`} d={petal(72, 88, 6)} fill={i % 2 ? KZ.cobalt : KZ.rani} />
      ))}
      <circle cx={R} cy={R} r={73} fill={KZ.cream} />
      <circle cx={R} cy={R} r={73} fill="none" stroke={KZ.marigold} strokeWidth={2.5} />
      {big.map((a) => (
        <path key={`b${a}`} transform={`rotate(${a} ${R} ${R})`} d={petal(26, 68, 13)} fill={KZ.red} />
      ))}
      {big.map((a) => (
        <path
          key={`v${a}`}
          transform={`rotate(${a} ${R} ${R})`}
          d={`M${R} ${R - 34}V${R - 58}`}
          stroke={KZ.cream}
          strokeWidth={1.6}
          strokeLinecap="round"
        />
      ))}
      {small.map((a) => (
        <path key={`m${a}`} transform={`rotate(${a} ${R} ${R})`} d={petal(24, 52, 8)} fill={KZ.marigold} />
      ))}
      <circle cx={R} cy={R} r={24} fill={KZ.forest} />
      <circle cx={R} cy={R} r={17} fill={KZ.cream} />
      {ring(8).map((a) => (
        <circle key={`c${a}`} transform={`rotate(${a} ${R} ${R})`} cx={R} cy={R - 11} r={2.2} fill={KZ.rani} />
      ))}
      <circle cx={R} cy={R} r={5.5} fill={KZ.red} />
    </svg>
  );
}

/** The line colour helpers, re-exported for page agents composing their own SVG. */
export { INK as ORNAMENT_INK };

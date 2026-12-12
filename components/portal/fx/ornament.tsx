'use client';

/**
 * Ornament kit for the FX components: small inline-SVG pieces of Indian and
 * Assamese craft that the FX components dress themselves in.
 *
 *  - WeaveBand      gamosa / mekhela-chador / truck-art woven trims (x or y)
 *  - AlpanaCorner   a quarter alpana: lotus petals, rings and kolam dots
 *  - RangoliMedallion  a full rosette for "success" moments and card backs
 *  - JaaliOverlay   pierced-stone lattice as a faint texture (theme coloured)
 *  - JharokhaFrame  cusped window arch for avatars / initials
 *  - KolamRule      a dotted, looped divider line
 *  - Diya, Tassel   pull-cord ends
 *  - PaperBurst     marigold / gamosa-red paper bits or petals flying out
 *
 * These are deliberately local to components/portal/fx so the FX kit has no
 * hard dependency on another agent's work. When components/portal/patterns/
 * lands, the shared versions there can replace these one for one (see the
 * README in this folder for the mapping).
 *
 * Colour: anything that must follow light/dark uses `currentColor` (through
 * CSS masks) or portal tokens; the woven trims keep their real thread
 * colours, which read on both grounds like an actual border sewn on.
 */

import React, { useMemo, type CSSProperties, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '@/lib/core/utils';
import { CONFETTI, useReducedMotionFlag } from './shared';

/* ─── helpers ─────────────────────────────────────────────────────────── */

/** An SVG string as a CSS url() (safe for any characters). */
export function svgUrl(svg: string): string {
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

const P = {
  red: '#c8102e',
  cream: '#f5e9cf',
  ink: '#1c130c',
  green: '#0f5e48',
  deep: '#0a3b2f',
  gold: '#e3a936',
  brass: '#9c5d14',
  marigold: '#f6b51e',
  rani: '#e2387a',
  cobalt: '#2343b8',
};

/* ─── Woven bands ─────────────────────────────────────────────────────── */

/** Gamosa: red bars and the woven lozenge, on raw cotton (same art as .kz-gamosa). */
const GAMOSA_TILE = `<g fill='${P.red}'><rect y='0' width='48' height='4'/><rect y='7' width='48' height='1.2'/><rect y='25.8' width='48' height='1.2'/><rect y='30' width='48' height='4'/><path d='M22 10h4v2h2v2h2v2h2v2h-2v2h-2v2h-2v2h-4v-2h-2v-2h-2v-2h-2v-2h2v-2h2v-2h2z'/><rect x='0' y='16' width='6' height='2'/><rect x='42' y='16' width='6' height='2'/><rect x='9' y='16' width='2' height='2'/><rect x='13' y='16' width='2' height='2'/><rect x='33' y='16' width='2' height='2'/><rect x='37' y='16' width='2' height='2'/></g><path d='M23 14h2v2h2v2h-2v2h-2v-2h-2v-2h2z' fill='${P.cream}'/>`;

/** Mekhela-chador border: muga-gold temple teeth and a lozenge on red silk. */
const MEKHELA_TILE = `<rect width='40' height='22' fill='${P.red}'/><g fill='${P.gold}'><rect y='1' width='40' height='1.4'/><rect y='19.6' width='40' height='1.4'/><path d='M0 3.4h8l-4 4zM8 3.4h8l-4 4zM16 3.4h8l-4 4zM24 3.4h8l-4 4zM32 3.4h8l-4 4z'/><path d='M0 18.6h8l-4-4zM8 18.6h8l-4-4zM16 18.6h8l-4-4zM24 18.6h8l-4-4zM32 18.6h8l-4-4z'/><path d='M20 7.2l3.8 3.8-3.8 3.8-3.8-3.8z'/></g><path d='M20 9.6l1.4 1.4-1.4 1.4-1.4-1.4z' fill='${P.green}'/><circle cx='6' cy='11' r='1.1' fill='${P.cream}'/><circle cx='34' cy='11' r='1.1' fill='${P.cream}'/>`;

/** Truck-art: painted chevron bunting with mirror dots. */
const TRUCK_TILE = `<rect width='36' height='16' fill='${P.ink}'/><path d='M0 0h12l-6 9z' fill='${P.rani}'/><path d='M12 0h12l-6 9z' fill='${P.marigold}'/><path d='M24 0h12l-6 9z' fill='${P.cobalt}'/><path d='M6 16l6-6 6 6z' fill='${P.green}'/><path d='M18 16l6-6 6 6z' fill='${P.red}'/><path d='M30 16l6-6v6zM0 16v-6l6 6z' fill='${P.marigold}'/><circle cx='6' cy='3' r='1.2' fill='${P.cream}'/><circle cx='18' cy='3' r='1.2' fill='${P.ink}'/><circle cx='30' cy='3' r='1.2' fill='${P.cream}'/>`;

const TILES = {
  gamosa: { svg: GAMOSA_TILE, w: 48, h: 34, ground: 'var(--kz-cream, #f5e9cf)' },
  mekhela: { svg: MEKHELA_TILE, w: 40, h: 22, ground: P.red },
  truck: { svg: TRUCK_TILE, w: 36, h: 16, ground: P.ink },
} as const;

export type WeaveKind = keyof typeof TILES;

function tileUrl(kind: WeaveKind, vertical: boolean): string {
  const t = TILES[kind];
  if (!vertical) {
    return svgUrl(`<svg xmlns='http://www.w3.org/2000/svg' width='${t.w}' height='${t.h}'>${t.svg}</svg>`);
  }
  return svgUrl(
    `<svg xmlns='http://www.w3.org/2000/svg' width='${t.h}' height='${t.w}'><g transform='translate(${t.h} 0) rotate(90)'>${t.svg}</g></svg>`
  );
}

/** Background style for a woven band of `thickness` px (repeats along the band). */
export function weaveStyle(kind: WeaveKind, thickness: number, vertical = false): CSSProperties {
  const t = TILES[kind];
  const along = (t.w * thickness) / t.h;
  return {
    backgroundColor: t.ground,
    backgroundImage: tileUrl(kind, vertical),
    backgroundRepeat: vertical ? 'repeat-y' : 'repeat-x',
    backgroundSize: vertical ? `${thickness}px ${along}px` : `${along}px ${thickness}px`,
    backgroundPosition: 'center',
  };
}

/** A woven trim: gamosa (default), mekhela border or truck-art bunting. */
export function WeaveBand({
  kind = 'gamosa',
  thickness = 12,
  vertical = false,
  className,
  style,
}: {
  kind?: WeaveKind;
  thickness?: number;
  vertical?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn('block shrink-0', className)}
      style={{
        ...(vertical ? { width: thickness, alignSelf: 'stretch' } : { height: thickness, width: '100%' }),
        ...weaveStyle(kind, thickness, vertical),
        ...style,
      }}
    />
  );
}

/* ─── Masks (theme-coloured textures) ────────────────────────────────── */

const JAALI_SVG = `<svg xmlns='http://www.w3.org/2000/svg' width='56' height='56'><g fill='none' stroke='#000' stroke-width='1.3'><path d='M28 4c6 8 6 16 0 24-6-8-6-16 0-24zM28 28c6 8 6 16 0 24-6-8-6-16 0-24zM4 28c8-6 16-6 24 0-8 6-16 6-24 0zM28 28c8-6 16-6 24 0-8 6-16 6-24 0z'/><circle cx='28' cy='28' r='2.4'/><path d='M0 0l8 8M56 0l-8 8M0 56l8-8M56 56l-8-8'/></g></svg>`;

const KOLAM_DOTS_SVG = `<svg xmlns='http://www.w3.org/2000/svg' width='14' height='14'><circle cx='7' cy='7' r='1.2' fill='#000'/></svg>`;

/** Faint pierced-stone lattice over a panel. Colour = currentColor. */
export function JaaliOverlay({
  className,
  opacity = 0.08,
  size = 56,
  dots = false,
}: {
  className?: string;
  opacity?: number;
  size?: number;
  /** Kolam dot grid instead of the lattice. */
  dots?: boolean;
}) {
  const url = svgUrl(dots ? KOLAM_DOTS_SVG : JAALI_SVG);
  const s = dots ? size / 4 : size;
  return (
    <span
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-0', className)}
      style={{
        backgroundColor: 'currentColor',
        opacity,
        maskImage: url,
        WebkitMaskImage: url,
        maskSize: `${s}px ${s}px`,
        WebkitMaskSize: `${s}px ${s}px`,
      }}
    />
  );
}

/* ─── Alpana / rangoli ───────────────────────────────────────────────── */

const f = (n: number) => n.toFixed(2);

function petal(cx: number, cy: number, angle: number, r0: number, r1: number, width: number): string {
  const a = angle;
  const x0 = cx + Math.cos(a) * r0;
  const y0 = cy + Math.sin(a) * r0;
  const x1 = cx + Math.cos(a) * r1;
  const y1 = cy + Math.sin(a) * r1;
  const mid = (r0 + r1) / 2;
  const nx = -Math.sin(a) * width;
  const ny = Math.cos(a) * width;
  const mx = cx + Math.cos(a) * mid;
  const my = cy + Math.sin(a) * mid;
  return `M${f(x0)} ${f(y0)}Q${f(mx + nx)} ${f(my + ny)} ${f(x1)} ${f(y1)}Q${f(mx - nx)} ${f(my - ny)} ${f(x0)} ${f(y0)}Z`;
}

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

/** A kolam-style divider: a dotted rule with a looped knot in the middle. */
export function KolamRule({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={cn('flex items-center gap-2 text-current', className)}>
      <span
        className="h-px flex-1"
        style={{ backgroundImage: 'radial-gradient(currentColor 1px, transparent 1.4px)', backgroundSize: '6px 2px', height: 2 }}
      />
      <svg viewBox="0 0 40 16" width="40" height="16" fill="none" stroke="currentColor" strokeWidth="1.3">
        <path d="M4 8c4-6 8-6 12 0s8 6 12 0 8-6 8 0-4 6-8 0-8-6-12 0-8 6-12 0z" />
        <circle cx="20" cy="8" r="1.4" fill="currentColor" />
      </svg>
      <span
        className="h-px flex-1"
        style={{ backgroundImage: 'radial-gradient(currentColor 1px, transparent 1.4px)', backgroundSize: '6px 2px', height: 2 }}
      />
    </span>
  );
}

/* ─── Jharokha ───────────────────────────────────────────────────────── */

/**
 * A cusped jharokha window: brass outline, a little finial and dome, and the
 * child (initials or an avatar) set inside the arch.
 */
export function JharokhaFrame({
  children,
  size = 96,
  className,
  innerClassName,
}: {
  children: ReactNode;
  /** Width in px; height is 1.2x. */
  size?: number;
  className?: string;
  innerClassName?: string;
}) {
  const arch = 'M14 118V58C14 38 30 24 50 15C70 24 86 38 86 58V118Z';
  const cusp =
    'M22 112V60c0-3 3-5 5-4c0-6 4-10 8-9c1-6 6-10 10-10c1-4 3-6 5-7c2 1 4 3 5 7c4 0 9 4 10 10c4-1 8 3 8 9c2-1 5 1 5 4v52z';
  return (
    <span className={cn('relative inline-block shrink-0', className)} style={{ width: size, height: size * 1.2 }}>
      <svg aria-hidden="true" viewBox="0 0 100 120" className="absolute inset-0 h-full w-full overflow-visible">
        {/* dome + finial */}
        <path d="M38 14c0-6 6-10 12-10s12 4 12 10z" fill="var(--kz-brass, #9c5d14)" />
        <path d="M50 0v5" stroke="var(--kz-brass, #9c5d14)" strokeWidth="2" strokeLinecap="round" />
        <circle cx="50" cy="1.6" r="1.8" fill="var(--kz-marigold, #f6b51e)" />
        <path d={arch} fill="var(--kz-brass-light, #e3a936)" stroke="var(--kz-brass, #9c5d14)" strokeWidth="2" />
        <path d={cusp} fill="#fbf3df" stroke="var(--kz-brass, #9c5d14)" strokeWidth="1.4" />
        {/* chhajja ledge and brackets */}
        <rect x="6" y="112" width="88" height="7" rx="1.5" fill="var(--kz-brass, #9c5d14)" />
        <path d="M14 112l-5 -7h10zM86 112l5 -7h-10z" fill="var(--kz-brass, #9c5d14)" />
        <g fill="var(--kz-red, #c8102e)">
          <circle cx="18" cy="66" r="1.6" />
          <circle cx="82" cy="66" r="1.6" />
          <circle cx="18" cy="84" r="1.6" />
          <circle cx="82" cy="84" r="1.6" />
          <circle cx="18" cy="102" r="1.6" />
          <circle cx="82" cy="102" r="1.6" />
        </g>
      </svg>
      <span
        className={cn('absolute grid place-items-center overflow-hidden', innerClassName)}
        style={{
          left: '22%',
          right: '22%',
          top: '27%',
          bottom: '7%',
          borderRadius: '50% 50% 0 0 / 34% 34% 0 0',
          color: 'var(--kz-ink, #1c130c)',
        }}
      >
        {children}
      </span>
    </span>
  );
}

/* ─── Pull-cord ends ─────────────────────────────────────────────────── */

/** A clay diya. `lit` shows a flickering flame and a warm glow. */
export function Diya({ lit, size = 30, className }: { lit: boolean; size?: number; className?: string }) {
  const reduce = useReducedMotionFlag();
  return (
    <svg aria-hidden="true" viewBox="0 0 40 34" width={size} height={(size * 34) / 40} className={cn('overflow-visible', className)}>
      {lit && (
        <circle cx="20" cy="9" r="13" fill="var(--kz-marigold, #f6b51e)" opacity="0.28" style={{ filter: 'blur(3px)' }} />
      )}
      <motion.path
        d="M20 2c3 4 4 7 4 9a4 4 0 0 1-8 0c0-2 1-5 4-9z"
        fill={lit ? 'var(--kz-marigold, #f6b51e)' : 'transparent'}
        stroke={lit ? 'var(--kz-red, #c8102e)' : 'transparent'}
        strokeWidth="0.8"
        style={{ originX: '50%', originY: '100%' }}
        animate={lit && !reduce ? { scaleY: [1, 1.12, 0.94, 1.06, 1], rotate: [0, -3, 2, -1, 0] } : { scaleY: 1, rotate: 0 }}
        transition={lit && !reduce ? { duration: 1.6, repeat: 3, ease: 'easeInOut' } : { duration: 0.2 }}
      />
      {lit && <path d="M20 7c1 2 1.6 3.4 1.6 4.4a1.6 1.6 0 0 1-3.2 0c0-1 .6-2.4 1.6-4.4z" fill="#fff6d6" />}
      <path d="M20 14v3" stroke="var(--kz-ink, #1c130c)" strokeWidth="1.2" strokeLinecap="round" />
      {/* the clay lamp */}
      <path d="M3 17h30c2 0 4-1 5-2c0 5-5 11-13 12h-10C8 26 3 22 3 17z" fill="var(--kz-brass, #9c5d14)" />
      <path d="M5 18h26" stroke="var(--kz-brass-light, #e3a936)" strokeWidth="1.2" />
      <path d="M9 22c3 1.5 6 2 11 2s8-.5 11-2" stroke="var(--kz-red, #c8102e)" strokeWidth="1" fill="none" strokeDasharray="1.5 2" />
      <path d="M14 27h12l-2 5h-8z" fill="var(--kz-brass, #9c5d14)" />
    </svg>
  );
}

/** A silk tassel: knot, gold binding and a red fringe. */
export function Tassel({ size = 22, className }: { size?: number; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 22 40" width={size} height={(size * 40) / 22} className={className}>
      <circle cx="11" cy="5" r="4.5" fill="var(--kz-red, #c8102e)" />
      <path d="M7.5 8h7l1.5 6h-10z" fill="var(--kz-red, #c8102e)" />
      <rect x="5" y="13" width="12" height="4" rx="1" fill="var(--kz-marigold, #f6b51e)" />
      <path d="M5 17h12l2 21H3z" fill="var(--kz-red, #c8102e)" />
      <g stroke="var(--kz-marigold, #f6b51e)" strokeWidth="0.8" opacity="0.8">
        <path d="M7 18l-1.5 19M10 18l-.5 19M13 18l.5 19M16 18l1.5 19" />
      </g>
    </svg>
  );
}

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

/* ─── Brass rivets, for signboards ───────────────────────────────────── */

export function Rivets({ inset = 6, className }: { inset?: number; className?: string }) {
  const dot = 'absolute h-[5px] w-[5px] rounded-full bg-[var(--kz-brass-light,#e3a936)] shadow-[inset_-1px_-1px_0_rgba(0,0,0,0.35)]';
  return (
    <span aria-hidden="true" className={cn('pointer-events-none absolute inset-0', className)}>
      <span className={dot} style={{ left: inset, top: inset }} />
      <span className={dot} style={{ right: inset, top: inset }} />
      <span className={dot} style={{ left: inset, bottom: inset }} />
      <span className={dot} style={{ right: inset, bottom: inset }} />
    </span>
  );
}

/* ─── Button tones (shared by the FX buttons) ────────────────────────── */

export type FxButtonTone = 'red' | 'forest' | 'ink' | 'marigold';

export const BUTTON_TONE: Record<FxButtonTone, { bg: string; fg: string; fill: string }> = {
  red: { bg: 'var(--kz-red, #c8102e)', fg: '#fff', fill: 'var(--kz-marigold, #f6b51e)' },
  forest: { bg: 'var(--kz-green, #0f5e48)', fg: 'var(--kz-cream, #f5e9cf)', fill: 'var(--kz-marigold, #f6b51e)' },
  ink: { bg: 'var(--kz-ink, #1c130c)', fg: 'var(--kz-cream, #f5e9cf)', fill: 'var(--kz-red, #c8102e)' },
  marigold: { bg: 'var(--kz-marigold, #f6b51e)', fg: 'var(--kz-ink, #1c130c)', fill: 'var(--kz-red, #c8102e)' },
};

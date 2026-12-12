import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/lib/core/utils';
import { KZ, INK } from './palette';

/*
 * Spot illustrations from Assam, drawn like the public site's poster art:
 * flat paint with a single outline. Fills are fixed paint colours; the
 * outline is --motif-line (ink by day, chalk-cream at night) so each motif
 * reads on both grounds. Decorative by default; pass `title` to expose one
 * to screen readers.
 */

export interface MotifProps {
  size?: number | string;
  className?: string;
  style?: CSSProperties;
  /** Accessible name. Without it the motif is aria-hidden. */
  title?: string;
}

function Motif({ size = 48, className, style, title, viewBox = '0 0 64 64', children }: MotifProps & { viewBox?: string; children: ReactNode }) {
  return (
    <svg
      viewBox={viewBox}
      width={size}
      height={size}
      className={cn('shrink-0', className)}
      style={style}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      <g strokeLinejoin="round" strokeLinecap="round" style={{ stroke: INK.line }} strokeWidth={1.4}>
        {children}
      </g>
    </svg>
  );
}

/** The japi: Assam's wide conical bamboo hat, with its red painted band. */
export function Japi(p: MotifProps) {
  return (
    <Motif {...p}>
      <ellipse cx="32" cy="41" rx="29" ry="7" fill={KZ.brassLight} />
      <ellipse cx="32" cy="41" rx="24" ry="4.6" fill="none" stroke={KZ.red} strokeDasharray="2 2.2" style={{ stroke: KZ.red }} />
      <path d="M8 40Q20 27 32 13Q44 27 56 40Q32 46 8 40Z" fill={KZ.goldSoft} />
      <path d="M14.5 33Q32 37 49.5 33L44.9 28Q32 31 19.1 28Z" fill={KZ.red} />
      <g fill={KZ.marigold} stroke="none" style={{ stroke: 'none' }}>
        <path d="M24 30.6l2-2 2 2-2 2zM30 31.4l2-2 2 2-2 2zM36 30.6l2-2 2 2-2 2z" />
      </g>
      <path d="M20 24Q32 26 44 24" fill="none" stroke={KZ.forest} style={{ stroke: KZ.forest }} strokeWidth={1.6} />
      <circle cx="32" cy="13" r="2.2" fill={KZ.red} />
    </Motif>
  );
}

/** The xorai: the bell-metal offering stand with its domed lid. */
export function Xorai(p: MotifProps) {
  return (
    <Motif {...p}>
      <path d="M20 58h24l-4-6H24Z" fill={KZ.brassLight} />
      <rect x="29" y="41" width="6" height="11" fill={KZ.brassLight} />
      <ellipse cx="32" cy="46" rx="5.5" ry="1.8" fill={KZ.brass} />
      <path d="M9 37Q32 46 55 37L51 33H13Z" fill={KZ.brassLight} />
      <path d="M17 33Q17 18 32 16Q47 18 47 33Z" fill={KZ.goldSoft} />
      <path d="M19 27Q32 30.5 45 27" fill="none" style={{ stroke: KZ.brass }} />
      <path d="M32 21l3 3.4-3 3.4-3-3.4z" fill={KZ.red} />
      <path d="M32 16L28.5 10.5Q32 5 35.5 10.5Z" fill={KZ.brassLight} />
      <circle cx="32" cy="5" r="1.8" fill={KZ.red} />
    </Motif>
  );
}

/** The one-horned rhino of Kaziranga, with a gamosa round its neck. */
export function Rhino(p: MotifProps) {
  return (
    <Motif {...p}>
      <path
        d="M6 38C6 34 8 31 12 30L14 29C16 27 18 25 21 24L22 19L25 23C30 20 40 19 48 21C55 23 59 28 59 35L59 47L54 47L53 41C49 43 43 43 39 42L38 47L33 47L32 41C28 41 24 40 22 39L21 47L16 47L16 41C12 41 8 41 6 38Z"
        fill={KZ.slate}
      />
      <path d="M10 31Q8 24 9 20Q12.5 25 15 29Z" fill={KZ.cream} />
      <path d="M44 21.6Q41.5 31 45 42M27.5 23Q25.5 32 28 40.5" fill="none" strokeWidth={1.1} opacity={0.55} />
      <path d="M59 30q3 2 2 6" fill="none" />
      <path d="M20.5 26Q22.6 33 21.6 40.4L24.6 40.6Q25.6 33 23.6 25Z" fill={KZ.red} />
      <path d="M21.3 30.5l2.7-.5M21.8 35l2.8-.3" fill="none" strokeWidth={0.9} style={{ stroke: KZ.cream }} />
      <circle cx="15.5" cy="31" r="1.1" fill={KZ.ink} stroke="none" style={{ stroke: 'none' }} />
    </Motif>
  );
}

/** Two leaves and a bud: Assam tea. */
export function TeaLeaf(p: MotifProps) {
  return (
    <Motif {...p}>
      <path d="M32 60Q30 44 32 24" fill="none" strokeWidth={2.2} style={{ stroke: KZ.forest }} />
      <path d="M31 41C22 43 10 37 6 27C16 25 27 31 31 41Z" fill={KZ.leaf} />
      <path d="M31 41Q20 34 8 28" fill="none" strokeWidth={0.9} style={{ stroke: KZ.sage }} />
      <path d="M32 32C40 34 52 28 58 16C46 15 36 22 32 32Z" fill={KZ.forest} />
      <path d="M32 32Q44 25 56 17" fill="none" strokeWidth={0.9} style={{ stroke: KZ.sage }} />
      <path d="M32 26C29 18 31 10 35 5C37 12 36 20 32 26Z" fill="#5fa86f" />
    </Motif>
  );
}

/** The bihu dhol: red barrel drum, laced, with its stick. */
export function Dhol(p: MotifProps) {
  return (
    <Motif {...p}>
      <path d="M46 15L58 6" fill="none" strokeWidth={2.4} style={{ stroke: KZ.brass }} />
      <path d="M14 21Q32 17 50 21V45Q32 49 14 45Z" fill={KZ.red} />
      <polyline points="17,22 22,44 28,21.5 34,44.5 40,21.5 46,44" fill="none" strokeWidth={1.2} style={{ stroke: KZ.cream }} />
      <path d="M19.5 20.5V45.5M44.5 20.5V45.5" fill="none" strokeWidth={2.4} style={{ stroke: KZ.marigold }} />
      <ellipse cx="14" cy="33" rx="5" ry="12" fill={KZ.cream} />
      <ellipse cx="50" cy="33" rx="5" ry="12" fill={KZ.cream} />
      <ellipse cx="50" cy="33" rx="2" ry="5" fill="none" opacity={0.5} />
    </Motif>
  );
}

/** The great hornbill on a branch: casqued yellow beak, black and white plumage. */
export function Hornbill(p: MotifProps) {
  return (
    <Motif {...p}>
      <path d="M6 58Q34 54 60 57" fill="none" strokeWidth={3} style={{ stroke: KZ.brass }} />
      <path d="M34 50L40 62L45 60L40 48Z" fill={KZ.cream} />
      <path d="M36.6 54.6L42.6 52.6" fill="none" strokeWidth={2.2} style={{ stroke: KZ.ink }} />
      <path d="M24 30C28 22 40 22 45 30C49 37 48 47 41 52L33 55C26 52 22 44 22 37C22 34 23 32 24 30Z" fill="#2a211a" />
      <path d="M27 42Q35 47 43 41" fill="none" strokeWidth={3} style={{ stroke: KZ.cream }} />
      <circle cx="24" cy="25" r="7.5" fill="#f4e4b4" />
      <path d="M18 23Q8 25 3 33Q11 29 19 28Z" fill={KZ.brassLight} />
      <path d="M20 19Q11 16 5 22Q12 20 20 22Z" fill={KZ.marigold} strokeWidth={1} />
      <circle cx="25" cy="24" r="1.7" fill={KZ.red} strokeWidth={0.8} />
      <path d="M34 55v3M38 54v3" fill="none" />
    </Motif>
  );
}

/** The Brahmaputra: three rolling rows of river waves with foam curls. */
export function BrahmaputraWaves({ boat = false, ...p }: MotifProps & { boat?: boolean }) {
  return (
    <Motif {...p}>
      {boat && (
        <g>
          <path d="M20 14Q32 20 44 14L41.5 18.5Q32 22 22.5 18.5Z" fill={KZ.brass} />
          <path d="M32 16V4L40 13Z" fill={KZ.cream} />
        </g>
      )}
      <path d="M0 28Q8 20 16 28T32 28T48 28T64 28" fill="none" strokeWidth={3} style={{ stroke: KZ.cobalt }} />
      <path d="M0 38Q8 30 16 38T32 38T48 38T64 38" fill="none" strokeWidth={3} style={{ stroke: '#5f9c8a' }} />
      <path d="M0 48Q8 40 16 48T32 48T48 48T64 48" fill="none" strokeWidth={3} style={{ stroke: '#4a6fe0' }} />
      <g fill={KZ.cream} strokeWidth={1}>
        <circle cx="8" cy="23.6" r="1.8" />
        <circle cx="40" cy="23.6" r="1.8" />
        <circle cx="24" cy="33.6" r="1.8" />
        <circle cx="56" cy="33.6" r="1.8" />
        <circle cx="8" cy="43.6" r="1.8" />
        <circle cx="40" cy="43.6" r="1.8" />
      </g>
    </Motif>
  );
}

/**
 * A clay diya with its flame. `lit` makes the flame flicker (CSS, transform
 * only, stops under reduced motion): one per screen at most.
 */
export function Diya({ lit = false, ...p }: MotifProps & { lit?: boolean }) {
  return (
    <Motif {...p}>
      <circle cx="51" cy="24" r="12" fill={KZ.marigold} opacity={0.18} stroke="none" style={{ stroke: 'none' }} />
      <path d="M6 38Q32 58 54 38Q46 34 36 35H22Q12 34 6 38Z" fill={KZ.terracotta} />
      <path d="M44 37Q55 31 60 33Q56 40 46 41Z" fill={KZ.terracotta} />
      <path d="M8 38.6Q32 42 52 38" fill="none" strokeWidth={1.6} style={{ stroke: KZ.marigold }} />
      <g fill={KZ.marigold} stroke="none" style={{ stroke: 'none' }}>
        <circle cx="18" cy="45" r="1.4" />
        <circle cx="26" cy="47.5" r="1.4" />
        <circle cx="34" cy="47.5" r="1.4" />
        <circle cx="42" cy="45" r="1.4" />
      </g>
      <g className={lit ? 'ed-flicker' : undefined}>
        <path d="M56 33C50 29 51 21 56.5 12C60 21 62 28 57.5 33Z" fill={KZ.marigold} />
        <path d="M56.6 32C54.5 29.5 55 25.5 56.8 21.5C58.6 25.5 59 29.5 57.2 32Z" fill={KZ.red} stroke="none" style={{ stroke: 'none' }} />
      </g>
    </Motif>
  );
}

/** The Rang Ghar's upturned boat roof (Ahom architecture), two tiers over arches. */
export function AhomRoof(p: MotifProps) {
  return (
    <Motif {...p}>
      <path d="M14 58V36H50V58Z" fill={KZ.cream} />
      <path d="M18 58V46Q22 40 26 46V58ZM29 58V46Q32 40 35 46V58ZM38 58V46Q42 40 46 46V58Z" fill={KZ.brass} opacity={0.85} />
      <path d="M3 34Q32 44 61 34L57 26Q32 36 7 26Z" fill={KZ.red} />
      <path d="M13 24Q32 31 51 24L48 17Q32 24 16 17Z" fill={KZ.forest} />
      <path d="M24 15Q32 18 40 15L32 6Z" fill={KZ.red} />
      <circle cx="32" cy="5" r="1.6" fill={KZ.marigold} />
    </Motif>
  );
}

export const SPOT_MOTIFS = {
  japi: Japi,
  xorai: Xorai,
  rhino: Rhino,
  tea: TeaLeaf,
  dhol: Dhol,
  hornbill: Hornbill,
  waves: BrahmaputraWaves,
  diya: Diya,
  roof: AhomRoof,
} as const;

export type SpotMotifName = keyof typeof SPOT_MOTIFS;

/** Any spot motif by name: <SpotMotif name="rhino" size={56} />. */
export function SpotMotif({ name, ...p }: MotifProps & { name: SpotMotifName }) {
  const M = SPOT_MOTIFS[name];
  return <M {...p} />;
}

import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/lib/core/utils';
import { KZ } from './palette';

/*
 * Truck art: the hand-painted lettering panels of India's highways ("Horn
 * OK Please"), framed in a double painted rule with flowers at the ends.
 * The panel is a solid colour, so lettering on it always reads. The colours
 * are paint, fixed in both themes.
 */

type PanelTone = 'night' | 'marigold' | 'forest' | 'rani' | 'cream';

const PANEL: Record<PanelTone, { bg: string; fg: string; rule: string; inner: string; petal: string; heart: string }> = {
  // all text pairs are AA at the sizes used (≥4.5:1)
  night: { bg: KZ.indigo, fg: KZ.cream, rule: KZ.marigold, inner: KZ.rani, petal: KZ.rani, heart: KZ.marigold },
  marigold: { bg: KZ.marigold, fg: KZ.ink, rule: KZ.red, inner: KZ.cobalt, petal: KZ.red, heart: KZ.cobalt },
  forest: { bg: KZ.forest, fg: KZ.cream, rule: KZ.marigold, inner: KZ.cream, petal: KZ.marigold, heart: KZ.rani },
  rani: { bg: '#ea548c', fg: KZ.ink, rule: KZ.marigold, inner: KZ.ivory, petal: KZ.marigold, heart: KZ.cobalt },
  cream: { bg: KZ.ivory, fg: KZ.ink, rule: KZ.red, inner: KZ.cobalt, petal: KZ.rani, heart: KZ.marigold },
};

/** A six-petal painted flower, the truck-painter's full stop. */
export function TruckFlower({ size = 14, petal = KZ.rani, heart = KZ.marigold, className }: { size?: number; petal?: string; heart?: string; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" width={size} height={size} className={cn('shrink-0', className)}>
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <ellipse key={a} cx="10" cy="4.6" rx="2.8" ry="4" fill={petal} transform={`rotate(${a} 10 10)`} />
      ))}
      <circle cx="10" cy="10" r="3" fill={heart} />
    </svg>
  );
}

const SIZES = {
  sm: { pad: 'px-2.5 py-1 text-[0.68rem] gap-1.5', flower: 10 },
  md: { pad: 'px-3.5 py-1.5 text-[0.8rem] gap-2', flower: 13 },
  lg: { pad: 'px-5 py-2.5 text-[1rem] gap-2.5', flower: 17 },
};

/**
 * A lettering panel à la "Horn OK Please": use for a section's eyebrow, a
 * page's kicker, a status sign. Akasha capitals on a painted plate.
 */
export function TruckArtPanel({
  children,
  tone = 'night',
  size = 'md',
  flourish = true,
  as: Tag = 'span',
  tilt = 0,
  className,
  style,
}: {
  children: ReactNode;
  tone?: PanelTone;
  size?: 'sm' | 'md' | 'lg';
  /** Painted flowers at both ends. */
  flourish?: boolean;
  as?: 'span' | 'div' | 'p' | 'h1' | 'h2' | 'h3';
  /** Degrees; a hand-hung sign sits a little off true. */
  tilt?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const p = PANEL[tone];
  const s = SIZES[size];
  return (
    <Tag
      className={cn(
        'inline-flex w-fit items-center whitespace-nowrap rounded-[0.55rem] font-sign uppercase leading-none tracking-[0.14em]',
        s.pad,
        className
      )}
      style={{
        backgroundColor: p.bg,
        color: p.fg,
        // painted double rule: outer colour, a gap of the plate, inner thread
        boxShadow: `inset 0 0 0 2px ${p.rule}, inset 0 0 0 3.5px ${p.bg}, inset 0 0 0 4.5px ${p.inner}`,
        rotate: tilt ? `${tilt}deg` : undefined,
        ...style,
      }}
    >
      {flourish && <TruckFlower size={s.flower} petal={p.petal} heart={p.heart} />}
      <span className="pt-[0.12em]">{children}</span>
      {flourish && <TruckFlower size={s.flower} petal={p.petal} heart={p.heart} />}
    </Tag>
  );
}

export type { PanelTone as TruckArtTone };

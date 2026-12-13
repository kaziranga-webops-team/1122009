'use client';

import type { CSSProperties } from 'react';
import { cn } from '@/lib/core/utils';
import { TILES, type WeaveKind } from './constants';
import { svgUrl } from './utils';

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

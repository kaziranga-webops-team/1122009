import type { CSSProperties } from 'react';
import { cn } from '@/lib/core/utils';

/*
 * Background repeats as overlay layers. Each renders an absolutely
 * positioned, pointer-events-none <div> filling its nearest positioned
 * parent (give the parent `relative` and, if it has rounded corners,
 * `overflow-hidden`). The tiles are mono and re-ink themselves at night.
 *
 *   fade   'none'   the whole surface
 *          'left'   pattern on the right, melting toward the left (text side)
 *          'right'  the mirror
 *          'down'   pattern at the top, melting downwards
 *          'radial' a soft pool in the middle (behind a medallion or empty state)
 */

type Fade = 'none' | 'left' | 'right' | 'down' | 'up' | 'radial';

interface TileProps {
  fade?: Fade;
  /** 0–1, multiplies the tile's own (already faint) ink. */
  opacity?: number;
  className?: string;
  style?: CSSProperties;
}

const FADE_TO: Record<Exclude<Fade, 'none' | 'radial'>, string> = {
  left: 'to left',
  right: 'to right',
  down: 'to bottom',
  up: 'to top',
};

function Tile({ tile, fade = 'none', opacity = 1, className, style }: TileProps & { tile: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-0',
        tile,
        fade === 'radial' ? 'ed-fade-radial' : fade !== 'none' && 'ed-fade-mask',
        className
      )}
      style={{
        opacity,
        ...(fade !== 'none' && fade !== 'radial' ? ({ '--fade-to': FADE_TO[fade] } as CSSProperties) : null),
        ...style,
      }}
    />
  );
}

/** Mughal/Rajasthani jaali screen: interlaced circles. For sidebars, hero banners, header panels. */
export const JaaliLattice = (p: TileProps) => <Tile tile="ed-jaali" {...p} />;

/** Paisley (buta/kalka) half-drop repeat with little four-dot flowers. */
export const PaisleyTile = (p: TileProps) => <Tile tile="ed-paisley" {...p} />;

/** Lotus repeat. Calm; good behind profile and welcome areas. */
export const LotusTile = (p: TileProps) => <Tile tile="ed-lotus" {...p} />;

/** Sanganeri/Bagru block print: madder flowers in a dotted indigo lattice. */
export const BlockPrintTile = (p: TileProps) => <Tile tile="ed-blockprint" {...p} />;

/** Kolam pulli dot grid with its threading curves. For empty grounds and wells. */
export const KolamTile = (p: TileProps) => <Tile tile="ed-kolam" {...p} />;

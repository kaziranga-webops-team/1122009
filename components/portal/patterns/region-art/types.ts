import type { CSSProperties, FC } from 'react';
import type { Region } from '@/lib/portal/regions';

export type FolkKey =
  | 'house'
  | 'warli'
  | 'madhubani'
  | 'kolam'
  | 'alpana'
  | 'chikankari'
  | 'phulkari'
  | 'kalamkari'
  | 'kasuti'
  | 'jaali'
  | 'bandhani';

export interface MedallionProps {
  size?: number | string;
  className?: string;
  style?: CSSProperties;
  /** Slow 90s turn. One ambient element per screen at most. */
  spin?: boolean;
}

export interface BandPatternProps {
  /** sm 20px · md 32px · lg 44px, or a number of px. */
  size?: 'sm' | 'md' | 'lg' | number;
  className?: string;
  style?: CSSProperties;
}

export interface RegionArt {
  key: FolkKey;
  region: Region | 'House';
  tradition: string;
  origin: string;
  /** One line on the tradition, for a tooltip or the pass's back. */
  blurb: string;
  /** Hex colours of the tradition: its ground, its line, two accents. */
  palette: { ground: string; ink: string; accent: string; accent2: string };
  /** CSS class of the painted band (needs a height). */
  bandClass: string;
  /** CSS class of the faint background repeat. */
  Tile: string;
  BandPattern: FC<BandPatternProps>;
  /** The Tile as an absolutely positioned overlay layer. */
  TileLayer: FC<{ className?: string; opacity?: number }>;
  Medallion: FC<MedallionProps>;
}

/** One catalogue entry: the art minus the pieces built at runtime, plus its CSS classes. */
export type Spec = Omit<RegionArt, 'region' | 'BandPattern' | 'TileLayer' | 'bandClass' | 'Tile'> & { band: string; tile: string };

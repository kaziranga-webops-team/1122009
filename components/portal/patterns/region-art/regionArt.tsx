import type { FC } from 'react';
import { cn } from '@/lib/core/utils';
import { toRegion, type Region } from '@/lib/portal/regions';
import { BAND_PX } from './constants';
import { SPECS } from './specs';
import type { BandPatternProps, FolkKey, RegionArt } from './types';

/*
 * EVERY REGION, PAINTED.
 *
 * Each region of the house gets its own folk-art tradition. The house frame
 * stays Assamese (gamosa, mekhela, xorai, japi, rhino); a member's region is
 * the personal layer on their greeting band, pass, avatar ring, podium.
 *
 *   const art = getRegionArt(profile.region);
 *   <art.BandPattern size="md" />           painted header band (CSS, one div)
 *   <div className={art.Tile} />           faint mono repeat (theme-aware)
 *   <art.Medallion size={88} />            a painted roundel (inline SVG)
 *
 * Drawn from each tradition's visual grammar (the research sketches were
 * not ready, see README). All decorative: aria-hidden.
 *
 * Each tradition's medallion is its own file in this folder; the catalogue
 * (names, palettes, CSS classes) is specs.ts.
 */

export const REGION_FOLK: Record<Region, FolkKey> = {
  Mumbai: 'warli',
  Patna: 'madhubani',
  Chennai: 'kolam',
  Kolkata: 'alpana',
  Lucknow: 'chikankari',
  Chandigarh: 'phulkari',
  Hyderabad: 'kalamkari',
  Bengaluru: 'kasuti',
  Delhi: 'jaali',
  Other: 'bandhani',
};

const cache = new Map<FolkKey, Omit<RegionArt, 'region'>>();

function build(key: FolkKey): Omit<RegionArt, 'region'> {
  const hit = cache.get(key);
  if (hit) return hit;
  const { band, tile, ...spec } = SPECS[key];
  const BandPattern: FC<BandPatternProps> = ({ size = 'md', className, style }) => {
    const h = typeof size === 'number' ? size : BAND_PX[size];
    return (
      <div
        aria-hidden="true"
        className={cn(band, 'w-full shrink-0', className)}
        // the gamosa class has a fixed tile size; the folk bands already scale
        style={{ height: h, ...(key === 'house' ? { backgroundSize: 'auto 100%' } : null), ...style }}
      />
    );
  };
  BandPattern.displayName = `${spec.tradition}Band`;
  const TileLayer: FC<{ className?: string; opacity?: number }> = ({ className, opacity = 1 }) => (
    <div aria-hidden="true" className={cn('pointer-events-none absolute inset-0', tile, className)} style={{ opacity }} />
  );
  TileLayer.displayName = `${spec.tradition}Tile`;
  const art = { ...spec, bandClass: band, Tile: tile, BandPattern, TileLayer };
  cache.set(key, art);
  return art;
}

/**
 * The folk-art set for a member's region. Accepts the stored region string
 * in any case ("mumbai ", "MUMBAI"); empty or missing gives the house's own
 * Assamese set; an unknown city gives 'Other' (Rajasthan).
 */
export function getRegionArt(region: Region | string | null | undefined): RegionArt {
  const r = toRegion(region ?? '');
  if (!r) return { ...build('house'), region: 'House' };
  return { ...build(REGION_FOLK[r]), region: r };
}

/** The set for a tradition by name (for galleries and previews). */
export function getFolkArt(key: FolkKey): Omit<RegionArt, 'region'> {
  return build(key);
}

export const FOLK_KEYS = Object.keys(SPECS) as FolkKey[];

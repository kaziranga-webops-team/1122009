import type { CSSProperties } from 'react';
import { Gamosa } from '@/components/kz/Motifs';
import { cn } from '@/lib/core/utils';

/*
 * Woven and painted bands. Each is one <div> with a CSS data-URI background
 * (classes in app/styles/portal/retro.css and folk-art.css), so a band costs nothing to render and can be
 * used in lists. They keep their own cloth/tin ground in both themes.
 */

type Orientation = 'horizontal' | 'vertical';

interface BandProps {
  orientation?: Orientation;
  /** sm = a trim (17–18px), lg = a statement band (22–34px). */
  size?: 'sm' | 'lg';
  className?: string;
  style?: CSSProperties;
}

/**
 * The gamosa's red-on-white woven border: two bands, two threads and a row
 * of stepped diamonds. Horizontal bands reuse the house's own kz Gamosa.
 */
export function GamosaBorder({ orientation = 'horizontal', size = 'sm', className, style }: BandProps) {
  if (orientation === 'horizontal' && !style) {
    return <Gamosa thin={size === 'sm'} className={cn('w-full', className)} />;
  }
  if (orientation === 'horizontal') {
    return <div aria-hidden="true" className={cn('ed-gamosa w-full', size === 'lg' && 'ed-gamosa-lg', className)} style={style} />;
  }
  return <div aria-hidden="true" className={cn('ed-gamosa-v self-stretch', size === 'lg' && 'ed-gamosa-lg', className)} style={style} />;
}

/**
 * The border of a mekhela-chador: muga-gold silk, red rules, forest temple
 * teeth and a running row of diamonds and flowers.
 */
export function MekhelaBand({ orientation = 'horizontal', size = 'sm', className, style }: BandProps) {
  return orientation === 'horizontal' ? (
    <div aria-hidden="true" className={cn('ed-mekhela w-full', size === 'lg' && 'ed-mekhela-lg', className)} style={style} />
  ) : (
    <div aria-hidden="true" className={cn('ed-mekhela-v self-stretch', size === 'lg' && 'ed-mekhela-lg', className)} style={style} />
  );
}

/**
 * A truck-art trim: rani/marigold/cobalt/forest chevrons, a painted flower
 * and the watchful eye, on ivory tin.
 */
export function TruckArtBorder({ orientation = 'horizontal', size = 'sm', className, style }: BandProps) {
  return orientation === 'horizontal' ? (
    <div aria-hidden="true" className={cn('ed-truckart w-full', size === 'lg' && 'ed-truckart-lg', className)} style={style} />
  ) : (
    <div aria-hidden="true" className={cn('ed-truckart-v self-stretch', size === 'lg' && 'ed-truckart-lg', className)} style={style} />
  );
}

/** A thin rolling Brahmaputra wave line (cobalt by day, sage at night). */
export function WavesBorder({ className, style }: { className?: string; style?: CSSProperties }) {
  return <div aria-hidden="true" className={cn('ed-waves w-full', className)} style={style} />;
}

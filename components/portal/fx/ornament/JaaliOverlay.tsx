'use client';

import { cn } from '@/lib/core/utils';
import { svgUrl } from './utils';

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

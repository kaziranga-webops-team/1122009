'use client';

import { useState } from 'react';
import { cdnImage } from '@/lib/content/api';
import { getFolkArt } from '@/components/portal/patterns/region-art/regionArt';
import { getOptimizedImageUrl } from '@/lib/portal/utils/imageFormatter';
import { cn } from '@/lib/core/utils';

const house = getFolkArt('house');

/**
 * An event's poster at any size, always whole: another shape sits over a soft
 * blur of itself, never cropped. An event without a poster gets the house's
 * own painted roundel, never a stock photo or a broken-image icon. The parent
 * gives the frame (its size, radius and `relative`).
 */
export function PosterImage({ src, width, className }: { src?: string | null; /** The widest it is drawn, doubled for sharp screens. */ width: number; className?: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  const direct = getOptimizedImageUrl(src);
  if (!direct || failed === direct) {
    return (
      <span aria-hidden className={cn('absolute inset-0 grid place-items-center overflow-hidden bg-surface-tint', className)}>
        <house.TileLayer />
        <span className="relative grid w-1/2 max-w-28 place-items-center [&>svg]:h-auto [&>svg]:w-full">
          <house.Medallion size={88} />
        </span>
      </span>
    );
  }
  const url = cdnImage(direct, width);
  return (
    <span className={cn('absolute inset-0 overflow-hidden bg-surface-tint', className)}>
      {/* The blurred copy is tiny: it only lends its colours. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={cdnImage(direct, 64)} alt="" aria-hidden loading="lazy" className="absolute inset-0 h-full w-full scale-125 object-cover opacity-70 blur-lg" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt="" loading="lazy" decoding="async" onError={() => setFailed(direct)} className="relative h-full w-full object-contain" />
    </span>
  );
}

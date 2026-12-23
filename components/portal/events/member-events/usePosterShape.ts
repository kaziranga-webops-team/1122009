'use client';

import { useCallback, useState, type SyntheticEvent } from 'react';

/** Most posters are 4:5, so a card waits in that shape until its poster says otherwise. */
const USUAL = 0.8;
const KEY = 'kz-poster-shapes';

let known: Record<string, number> | null = null;
function shapes(): Record<string, number> {
  if (known) return known;
  try {
    known = JSON.parse(localStorage.getItem(KEY) || '{}') as Record<string, number>;
  } catch {
    known = {};
  }
  return known;
}

/**
 * A poster's own shape (width ÷ height), read when the image loads and
 * remembered on this device, so on the next visit the cards are drawn right
 * from the start and nothing moves.
 */
export function usePosterShape(src: string | null): [number, (e: SyntheticEvent<HTMLImageElement>) => void] {
  const [found, setFound] = useState<{ src: string; shape: number } | null>(null);
  const onLoad = useCallback(
    (e: SyntheticEvent<HTMLImageElement>) => {
      const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
      if (!src || !w || !h) return;
      const shape = Math.round((w / h) * 1000) / 1000;
      setFound({ src, shape });
      const all = shapes();
      if (all[src] === shape) return;
      all[src] = shape;
      try {
        // The latest 300 are plenty; old events drop out.
        localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(Object.entries(all).slice(-300))));
      } catch {
        /* private mode: the shape is simply read again next time */
      }
    },
    [src]
  );
  const shape = !src ? USUAL : found?.src === src ? found.shape : (typeof window !== 'undefined' && shapes()[src]) || USUAL;
  return [shape, onLoad];
}

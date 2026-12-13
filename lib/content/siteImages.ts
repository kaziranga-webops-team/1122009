"use client";

import { useEffect, useState } from "react";

export { SITE_IMAGE_SLOTS, type SiteImageSlot } from "@/lib/content/siteImageSlots";

type SiteImage = { url: string; alt: string };

let loaded: Promise<Record<string, SiteImage>> | null = null;
/** Once they have arrived, kept for the visit: the next page shows them on its first frame. */
let cache: Record<string, SiteImage> | null = null;

function load(): Promise<Record<string, SiteImage>> {
  loaded ??= fetch("/api/site-images")
    .then((r) => (r.ok ? r.json() : []))
    .then((rows: { slot: string; url: string; alt: string }[]) =>
      Object.fromEntries((Array.isArray(rows) ? rows : []).filter((r) => r.url).map((r) => [r.slot, { url: r.url, alt: r.alt }]))
    )
    .catch(() => ({}) as Record<string, SiteImage>)
    .then((m) => {
      // A failed or empty answer is not kept: the next page asks again,
      // rather than the whole visit going without pictures.
      if (Object.keys(m).length) cache = m;
      else loaded = null;
      return m;
    });
  return loaded;
}

/**
 * The uploaded pictures, by slot, and whether they have arrived. Until they
 * have, a place for a picture should stay plain rather than show a stand-in
 * that is then swapped out.
 */
export function useSiteImageState(): { images: Record<string, SiteImage>; ready: boolean } {
  const [map, setMap] = useState<Record<string, SiteImage> | null>(cache);
  useEffect(() => {
    let alive = true;
    void load().then((m) => alive && setMap(m));
    return () => {
      alive = false;
    };
  }, []);
  return { images: map ?? {}, ready: map !== null };
}

/** The uploaded pictures, by slot; empty until they arrive (and if there are none). */
export function useSiteImages(): Record<string, SiteImage> {
  return useSiteImageState().images;
}

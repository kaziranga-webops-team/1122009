"use client";

import { useState } from "react";
import { PHONE_WIDE, smallerCopies } from "@/lib/content/api";
import type { Person } from "@/components/council/council-page/types";

/** How wide a poster shows. The opening film uses it too, so both take the same copy. */
export const POSTER_SIZES = `${PHONE_WIDE}, 400px`;

/**
 * The person's picture. Most are designed posters with their name and role
 * already lettered on, so it is shown whole at its own shape, never cropped
 * and never written over. With no picture: their initial on a 4:5 tile.
 */
export default function Poster({ p, className = "", sizeText = "text-[3rem]", rounded = "", eager = false }: { p: Person; className?: string; sizeText?: string; rounded?: string; /** On screen first: fetched at once. */ eager?: boolean }) {
  const [broken, setBroken] = useState(false);
  return p.image && !broken ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={p.image} {...smallerCopies(p.image, POSTER_SIZES)} alt={`${p.name}, ${p.role}`} loading={eager ? "eager" : "lazy"} decoding="async" onError={() => setBroken(true)} className={`block h-auto w-full ${rounded} ${className}`} />
  ) : (
    <span aria-label={p.name} className={`grid aspect-[4/5] w-full place-items-center bg-[#1c130c] font-[family-name:var(--kz-f-display)] text-[#e3a936] ${rounded} ${sizeText} ${className}`}>
      {p.name.charAt(0)}
    </span>
  );
}

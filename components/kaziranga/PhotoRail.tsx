"use client";

import { useRef } from "react";
import RailArrows from "@/components/kz/RailArrows";
import Photo from "@/components/kaziranga/Photo";
import type { ForestPhoto } from "@/lib/kaziranga/photos";

/**
 * Animals side by side on a coloured band, each a framed photo with a line or two.
 * On a phone they are one row to swipe, with arrows under it, so eight birds
 * take one screen; from 640px up they fill a grid.
 */
export default function PhotoRail({ label, items }: { label: string; items: { name: string; text: string; photo: ForestPhoto }[] }) {
  const rail = useRef<HTMLUListElement>(null);
  return (
    <>
      <ul
        ref={rail}
        aria-label={label}
        className="no-scrollbar -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto overscroll-x-contain px-5 pb-6 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-x-8 sm:gap-y-10 sm:overflow-visible sm:p-0 lg:grid-cols-4"
      >
        {items.map((a) => (
          <li key={a.name} className="w-[min(78vw,20rem)] shrink-0 snap-start sm:w-auto">
            <Photo photo={a.photo} sizes="(min-width: 1024px) 22vw, (min-width: 640px) 45vw, 78vw" crop="aspect-[4/3]" dark />
            <h3 className="kz-serif mt-3 text-[1.55rem]">{a.name}</h3>
            <p className="kz-body mt-1.5 text-[#f5e9cf]/90">{a.text}</p>
          </li>
        ))}
      </ul>
      <div className="sm:hidden">
        <RailArrows rail={rail} tone="color" />
      </div>
    </>
  );
}

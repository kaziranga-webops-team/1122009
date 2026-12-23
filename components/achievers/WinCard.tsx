"use client";

import { useState } from "react";
import { cdnImage, toDirectImageUrl } from "@/lib/content/api";
import type { Win } from "@/lib/achievers/achievers";

/**
 * One win: the photo, then the place, the name and the event. A team has one
 * photo twice as wide with everyone's name under it. Without a photo, the
 * first letter of the name stands in. From 640px up every photo in a row is
 * the same height (one column at 4:5), measured from the row itself.
 */
export default function WinCard({ win, green, eager }: { win: Win; green: boolean; eager: boolean }) {
  const [broken, setBroken] = useState(false);
  const team = win.names.length > 1;
  const width = team ? 1400 : 700;
  const src = win.photo ? cdnImage(toDirectImageUrl(win.photo, width), width) : "";

  return (
    <li className={`relative shrink-0 snap-start sm:w-auto ${team ? "w-[min(86vw,21.5rem)] sm:col-span-2" : "w-[min(76vw,19rem)]"}`}>
      <div className={`overflow-hidden rounded-[14px] bg-[#d9c7a3] shadow-[0_26px_40px_-24px_rgba(10,20,10,0.7)] sm:aspect-auto sm:h-[calc((100cqw-1.5rem)*0.625)] lg:h-[calc((100cqw-4.5rem)*0.3125)] ${team ? "aspect-[3/2]" : "aspect-[4/5]"}`}>
        {src && !broken ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={`${win.names.join(", ")}, ${win.place} in ${win.event}`}
            loading={eager ? "eager" : "lazy"}
            decoding="async"
            // A photo that failed before the page woke up never tells onError.
            ref={(img) => {
              if (img?.complete && img.naturalWidth === 0) setBroken(true);
            }}
            onError={() => setBroken(true)}
            // Faces sit in the upper part of a photo, so that part is kept.
            className="h-full w-full object-cover object-[50%_25%]"
          />
        ) : (
          <span aria-hidden className="kz-serif grid h-full place-items-center text-[7.5rem] text-[#8b7352]">
            {win.names[0]?.charAt(0)}
          </span>
        )}
      </div>
      <div className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3.5">
        <p className={`kz-serif text-[1.45rem] leading-[1.2] sm:text-[1.55rem] lg:text-[1.3rem] xl:text-[1.55rem] ${green ? "text-[#f0c65c]" : "text-[#c8102e]"}`}>{win.place}</p>
        <div>
          <h3 className={`kz-serif text-[1.45rem] leading-[1.2] [overflow-wrap:anywhere] sm:text-[1.55rem] lg:text-[1.3rem] xl:text-[1.55rem] ${team ? "sm:grid sm:grid-cols-2 sm:gap-x-5" : ""}`}>
            {win.names.map((n, i) => (
              <span key={i} className="block">
                {n}
                {i < win.names.length - 1 && <span className="sr-only">,</span>}
              </span>
            ))}
          </h3>
          <p className="mt-1 text-[1.05rem] leading-snug opacity-90">{win.event}</p>
        </div>
      </div>
    </li>
  );
}

"use client";

import { useRef } from "react";
import { ChapterTitle } from "@/components/kz/Motifs";
import { POSTERS } from "@/lib/content/posters";
import type { SiteImages } from "@/lib/content/siteImages";
import RailArrows from "@/components/kz/RailArrows";
import { cdnImage } from "@/lib/content/api";
import { INSTAGRAM } from "@/components/home/story/constants";

/* ═══ The poster wall — frames kept for the house's own artists ═════ */

export function PosterWall({ images }: { images: SiteImages }) {
  const rail = useRef<HTMLUListElement>(null);
  return (
    <section id="posters" className="kz-font relative scroll-mt-[var(--kz-header-h)] bg-[#f5e9cf] pb-16 pt-16 text-[#1c130c] md:pb-28 md:pt-24">
      <div className="mx-auto max-w-[90rem] px-5 sm:px-8 md:px-12">
        <ChapterTitle>The poster wall</ChapterTitle>
        <p className="kz-lead mt-6 max-w-xl text-[#4a3a29]">
          Posters made by members of the house. Made one? Send it to us on{" "}
          <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" className="kz-focus font-semibold text-[#c8102e] underline underline-offset-4">
            Instagram
          </a>
          .
        </p>

        {/* Phones: a strip to swipe through. Wider screens: three frames. */}
        <ul ref={rail} className="-mx-5 mt-10 flex snap-x snap-mandatory scroll-px-5 gap-5 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:mx-0 sm:mt-14 sm:grid sm:grid-cols-3 sm:gap-8 sm:overflow-visible sm:px-0 sm:pb-0">
          {POSTERS.map((poster, i) => {
            // A poster uploaded in the portal fills its frame.
            const up = images[`Home · Poster wall · ${poster.title}`];
            const p = up ? { ...poster, src: cdnImage(up.url, 900), alt: up.alt || poster.title } : poster;
            return (
            <li key={p.title} className={`w-[68%] shrink-0 snap-start sm:w-auto ${i === 1 ? "sm:mt-16" : ""}`}>
              <figure>
                <div className="kz-folio relative aspect-[3/4] overflow-hidden bg-[#ebd9b2]">
                  {p.src ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.src} alt={p.alt ?? p.title} loading="lazy" className="h-full w-full object-cover" />
                  ) : (
                    <div className="kz-halftone absolute inset-4 grid place-items-center border-2 border-dashed border-[#9c5d14]/40" style={{ ["--dot" as string]: "rgba(156,93,20,0.14)" }}>
                      <span className="kz-sign px-6 text-center text-[0.78rem] uppercase leading-relaxed tracking-[0.16em] text-[#9c5d14]">Reserved for a house poster</span>
                    </div>
                  )}
                </div>
                <figcaption className="mt-4 sm:mt-6">
                  <span className="kz-serif block text-[1.25rem] sm:text-[1.5rem]">{p.title}</span>
                  <span className="kz-sign mt-1 block text-[0.72rem] uppercase tracking-[0.12em] text-[#5e4a35]">
                    {p.artist ? `By ${p.artist}` : p.src ? "Made by the house" : "Coming soon"}
                  </span>
                </figcaption>
              </figure>
            </li>
            );
          })}
        </ul>
        <RailArrows rail={rail} className="mt-6" />
      </div>
    </section>
  );
}

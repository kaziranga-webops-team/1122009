"use client";

import type { ReactNode } from "react";
import { Play } from "lucide-react";
import LeadershipPodium from "@/components/council/council-page/LeadershipPodium";
import type { Person } from "@/components/council/council-page/types";

export type Reel = "playing" | "landing" | "off";

/** The page's title, set the same on the cover and in the opening, so one can turn into the other. */
export function CoverTitle({ lines }: { lines: string[] }) {
  return lines.map((line, i) => (
    <span key={line} className={`block lg:inline ${i ? "text-[#f5e9cf] lg:ml-[0.26em]" : "text-[#f6b51e]"}`}>
      {line}
    </span>
  ));
}

/**
 * The page's first screen, like a magazine cover on the house's crimson: the
 * title across the full width and the upper council standing under it. While
 * the opening plays its words wait, then come up as the posters land; the
 * posters themselves are swapped in only once their stand-ins arrive.
 */
export default function Cover({ title, intro, leaders, reel, onPlay, children }: { title: string[]; intro: string; leaders: Person[]; reel: Reel; onPlay: (() => void) | null; children?: ReactNode }) {
  const waiting = reel === "playing" ? "kz-film-wait" : "";
  return (
    <section id="leadership" aria-labelledby="council-title" data-reel={reel} className="kz-cover kz-cloth relative overflow-clip bg-[#c8102e] text-[#f5e9cf]">
      <div className="relative mx-auto flex min-h-[100svh] max-w-[90rem] flex-col px-5 pb-12 pt-[calc(var(--kz-header-h)+1.25rem)] sm:px-8 md:px-12 lg:pb-10 lg:pt-[calc(var(--kz-header-h)+0.75rem)]">
        <h1 id="council-title" data-film-title className={`kz-display kz-offset kz-film-title w-max whitespace-nowrap ${reel === "off" ? "" : "invisible"}`}>
          <CoverTitle lines={title} />
        </h1>
        {/* A phone meets the leaders first; the years and the ways on come after them. A laptop has room for those beside the intro. */}
        <div className="mt-4 grid min-w-0 gap-7 lg:mt-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-x-12 lg:gap-y-9">
          <p className={`max-w-[34rem] text-[1.08rem] leading-relaxed transition-opacity duration-700 lg:max-w-[30rem] ${waiting}`}>{intro}</p>
          {leaders.length > 0 && (
            <div className={`min-w-0 lg:col-span-2 lg:row-start-2 ${waiting || (reel === "landing" ? "kz-film-late" : "")}`}>
              <LeadershipPodium people={leaders} />
            </div>
          )}
          <div className={`space-y-6 lg:col-start-2 lg:row-start-1 lg:flex lg:flex-wrap lg:items-center lg:justify-end lg:gap-x-5 lg:gap-y-3 lg:space-y-0 ${waiting}`}>{children}</div>
          {onPlay && (
            <button type="button" onClick={onPlay} className={`kz-focus inline-flex min-h-11 items-center gap-2.5 justify-self-start text-[1rem] font-semibold underline decoration-2 underline-offset-[6px] hover:text-[#f6b51e] ${waiting}`}>
              <Play size={18} aria-hidden className="fill-current" /> Play the opening again
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

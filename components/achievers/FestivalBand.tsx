"use client";

import { useRef, useState } from "react";
import RailArrows from "@/components/kz/RailArrows";
import WinCard from "@/components/achievers/WinCard";
import type { FestivalWins } from "@/lib/achievers/achievers";

/**
 * One festival's winners, a year at a time, so the page stays short however
 * many years go up. On a phone they slide one by one, with arrows under them;
 * from 640px they fill rows.
 */
export default function FestivalBand({ data, green, first }: { data: FestivalWins; green: boolean; first: boolean }) {
  const rail = useRef<HTMLUListElement>(null);
  const [year, setYear] = useState(data.years[0].year);
  // A year can disappear when its last winner is removed.
  const shown = data.years.find((y) => y.year === year) ?? data.years[0];
  const id = data.festival.toLowerCase();

  const pick = (y: number) => {
    setYear(y);
    rail.current?.scrollTo({ left: 0, behavior: "instant" });
  };

  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`scroll-mt-[var(--kz-header-h)] ${green ? "bg-[#0f4a39] text-[#f5e9cf]" : ""}`}>
      <div className="mx-auto max-w-[90rem] px-5 py-10 sm:px-8 sm:py-14 md:px-12 md:py-16">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-x-8 gap-y-1 sm:mb-8">
          <h2 id={`${id}-title`} className={`kz-h2 ${green ? "text-[#f0c65c]" : ""}`}>
            {data.festival}
          </h2>
          {data.years.length === 1 ? (
            <p className="text-[1.12rem]">{shown.year}</p>
          ) : (
            <div role="group" aria-label={`${data.festival}, by year`} className="-mx-2 flex flex-wrap">
              {data.years.map((y) => (
                <button
                  key={y.year}
                  type="button"
                  aria-pressed={y.year === shown.year}
                  onClick={() => pick(y.year)}
                  className={`kz-focus inline-flex h-11 min-w-11 items-center justify-center px-2.5 text-[1.12rem] ${y.year === shown.year ? "font-semibold" : "opacity-80 hover:opacity-100"}`}
                >
                  <span className={`border-b-2 pb-0.5 ${y.year === shown.year ? "border-current" : "border-transparent"}`}>{y.year}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        <ul
          ref={rail}
          aria-label={`${data.festival} ${shown.year} winners`}
          className="no-scrollbar -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-3.5 overflow-x-auto overscroll-x-contain px-5 pb-6 sm:@container sm:mx-0 sm:grid sm:grid-flow-row-dense sm:grid-cols-2 sm:gap-x-6 sm:gap-y-10 sm:overflow-visible sm:p-0 lg:grid-cols-4"
        >
          {shown.wins.map((w, i) => (
            <WinCard key={w.id} win={w} green={green} eager={first && i < 2} />
          ))}
        </ul>
        <RailArrows rail={rail} tone={green ? "color" : "paper"} />
      </div>
    </section>
  );
}

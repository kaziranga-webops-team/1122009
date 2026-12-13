"use client";

import { useRef } from "react";
import { ChevronDown } from "lucide-react";
import type { MeetupRow } from "@/lib/content/api";
import type { Region } from "@/lib/portal/regions";
import { joinNames } from "@/lib/council/rcs";
import { tenureLabel } from "@/lib/council/council";
import { REGION_THEMES, regionImage } from "@/components/portal/home/RegionArt";
import { regionPalette } from "@/components/meetups/regionColors";
import RegionDeck from "@/components/meetups/region-deck/RegionDeck";
import { HINDI } from "./constants";
import type { RcEntry } from "./types";
import { meetupKey, regionName, regionSlug } from "./utils";

/**
 * One region, kept simple: its illustration as a banner with the name plate
 * set on it in the region's colour, three one-line facts, and the deck. The
 * panel ground is a tint of that same colour. No transform or z-index on the
 * panel, so a thrown ticket can fly over its neighbours.
 *
 * Under 640 px the banner is a slim strip and the whole strip is the button
 * that folds the region open or shut. The folding is CSS (hidden / sm:flex),
 * so the first paint is already right on either screen.
 */
export default function RegionPanel({
  region,
  meetups,
  total,
  cities,
  rc,
  open,
  onToggle,
  onShowOnMap,
}: {
  region: Region;
  meetups: MeetupRow[];
  total: number;
  cities: string[];
  rc?: RcEntry;
  /** Unfolded, on a phone. Wider screens always show every panel whole. */
  open: boolean;
  onToggle: () => void;
  onShowOnMap: (m: MeetupRow) => (() => void) | undefined;
}) {
  const itemRef = useRef<HTMLLIElement>(null);
  const palette = regionPalette(region);
  const theme = REGION_THEMES[region];
  const rcs = rc?.names ?? [];
  const name = regionName(region);
  const id = regionSlug(region);
  const shownCities = cities.slice(0, 3);
  const moreCities = cities.length - shownCities.length;
  const cityLine = shownCities.length ? `${shownCities.join(", ")}${moreCities > 0 ? ` +${moreCities} more` : ""}` : "Not recorded yet";
  const rcLine = rcs.length ? `${joinNames(rcs)}${rc?.tenure ? ` (${tenureLabel(rc.tenure)})` : ""}` : region === "Other" ? "Outside the house's regions" : "To be announced";
  const count = meetups.length === total ? `${total}` : `${meetups.length} of ${total}`;

  const toggle = () => {
    const opening = !open;
    onToggle();
    if (!opening) return;
    // The region open above folds shut as this one opens, which moves this
    // one up the page; bring its strip back to the top of the screen.
    requestAnimationFrame(() => {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      itemRef.current?.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
    });
  };

  return (
    <li ref={itemRef} id={id} className="scroll-mt-24">
      <article aria-labelledby={`${id}-name`} className="flex h-full flex-col overflow-hidden rounded-2xl border" style={{ background: palette.tint, color: palette.deep, borderColor: `${palette.deep}26` }}>
        {/* The illustration, with the name plate in the colour taken from it */}
        <header className="relative h-20 overflow-hidden sm:aspect-[16/6] sm:h-auto" style={{ background: theme.sky }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={regionImage(region, 640)}
            srcSet={`${regionImage(region, 640)} 640w, ${regionImage(region, 1200)} 1200w`}
            sizes="(min-width: 1280px) 30vw, (min-width: 640px) 46vw, 94vw"
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover"
            style={{ objectPosition: theme.focus }}
          />
          <div className="absolute bottom-2.5 left-3 rounded-md px-2.5 py-1 sm:bottom-3 sm:px-3 sm:py-1.5" style={{ background: palette.base, color: palette.onBase }}>
            <p lang="hi" aria-hidden="true" className="text-[0.7rem] leading-none opacity-90 sm:text-[0.78rem]">
              {HINDI[region]}
            </p>
            <h3 id={`${id}-name`} className="kz-display mt-0.5 text-[1.25rem] leading-none sm:text-[1.5rem]">
              {name}
            </h3>
          </div>

          {/* Phones only: the strip folds the region open or shut. */}
          <button
            type="button"
            aria-expanded={open}
            aria-controls={`${id}-body`}
            aria-label={`${name}: ${count} meetups`}
            onClick={toggle}
            className="kz-focus absolute inset-0 flex items-end justify-end gap-2 p-2.5 sm:hidden"
          >
            <span className="rounded-full px-2.5 py-1 text-[0.8rem] font-bold tabular-nums" style={{ background: palette.base, color: palette.onBase }}>
              {count}
            </span>
            <span className="grid h-8 w-8 place-items-center rounded-full bg-[#fffdf8]" style={{ color: palette.deep }}>
              <ChevronDown size={18} className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
            </span>
          </button>
        </header>

        <div id={`${id}-body`} className={`${open ? "flex" : "hidden"} kz-fade-in flex-1 flex-col sm:flex`}>
          {/* Three facts, one line each, the same rows on every panel */}
          <dl className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-3 gap-y-1.5 px-5 pt-4 text-[0.92rem]">
            <dt className="kz-label self-center text-[0.64rem] opacity-80">Meetups</dt>
            <dd className="font-semibold tabular-nums">{count}</dd>
            <dt className="kz-label self-center text-[0.64rem] opacity-80">Cities</dt>
            <dd className="truncate" title={cities.join(", ")}>
              {cityLine}
            </dd>
            <dt className="kz-label self-center text-[0.64rem] opacity-80">{rcs.length > 1 ? "RCs" : "RC"}</dt>
            <dd className="truncate" title={rcLine}>
              {rcLine}
            </dd>
          </dl>

          <div className="flex flex-1 items-start justify-center px-2 pb-6 pt-5">
            <RegionDeck
              // A new search deals a fresh, squared-up pile.
              key={meetups.map(meetupKey).join("~")}
              meetups={meetups}
              label={name}
              onShowOnMap={onShowOnMap}
              palette={palette}
              className="w-full"
            />
          </div>
        </div>
      </article>
    </li>
  );
}

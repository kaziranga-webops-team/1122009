"use client";

import { useRef } from "react";
import { ChevronDown } from "lucide-react";
import type { MeetupRow } from "@/lib/content/api";
import type { Region } from "@/lib/portal/regions";
import { tenureLabel } from "@/lib/council/council";
import { REGION_THEMES, regionImage } from "@/components/portal/home/RegionArt";
import { regionPalette } from "@/components/meetups/regionColors";
import RegionDeck from "@/components/meetups/region-deck/RegionDeck";
import { HINDI } from "./constants";
import type { RcEntry } from "./types";
import { joinNames, meetupKey, regionName, regionSlug } from "./utils";

/**
 * One region as a film poster: its illustration, the name on a full band of
 * the region's colour, and three plain lines (meetups, cities, RC), then the deck. The panel ground is a tint of that same colour. No transform or z-index on the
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
  const shownCities = cities.slice(0, cities.length > 3 ? 2 : 3);
  const moreCities = cities.length - shownCities.length;
  const cityNames = moreCities > 0 ? `${shownCities.join(", ")} and ${moreCities} more` : joinNames(shownCities).replace(" & ", " and ");
  const cityLine = cityNames || "Cities not recorded yet";
  const rcLine = rcs.length ? `${rcs.length > 1 ? "RCs" : "RC"}: ${joinNames(rcs)}${rc?.tenure ? ` (${tenureLabel(rc.tenure)})` : ""}` : region === "Other" ? "Outside the house's regions" : "RC: to be announced";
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
      <article aria-labelledby={`${id}-name`} className="group/panel flex h-full flex-col overflow-hidden rounded-2xl border" style={{ background: palette.tint, color: palette.deep, borderColor: `${palette.deep}26` }}>
        {/* The illustration, with the name plate in the colour taken from it */}
        <header className="relative h-20 overflow-hidden sm:h-auto" style={{ background: theme.sky }}>
          {/* Drawn a little large, which trims the plain edge some of the pictures
              carry. A slow push in, like the first shot of a film, while the pointer is on the card. */}
          <div className="absolute inset-0 overflow-hidden sm:static sm:aspect-[16/9]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={regionImage(region, 640)}
            srcSet={`${regionImage(region, 640)} 640w, ${regionImage(region, 1200)} 1200w`}
            sizes="(min-width: 1280px) 30vw, (min-width: 640px) 46vw, 94vw"
            alt=""
            loading="lazy"
            decoding="async"
            className="h-full w-full scale-[1.07] object-cover motion-safe:transition-transform motion-safe:duration-[2.4s] motion-safe:ease-out sm:motion-safe:group-hover/panel:scale-[1.13]"
            style={{ objectPosition: theme.focus }}
          />
          </div>
          <div className="absolute bottom-2.5 left-3 rounded-md px-2.5 py-1 sm:relative sm:bottom-auto sm:left-auto sm:flex sm:flex-row-reverse sm:items-baseline sm:justify-between sm:gap-3 sm:rounded-none sm:px-5 sm:pb-3 sm:pt-3.5" style={{ background: palette.base, color: palette.onBase }}>
            <p lang="hi" aria-hidden="true" className="text-[0.7rem] leading-none opacity-90 sm:text-[1.05rem]">
              {HINDI[region]}
            </p>
            <h3 id={`${id}-name`} className="kz-display mt-0.5 text-[1.25rem] leading-none sm:mt-0 sm:text-[2.1rem]">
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
            <span className="rounded-[8px] px-2.5 py-1.5 text-[0.8rem] font-bold tabular-nums" style={{ background: palette.base, color: palette.onBase }}>
              {count}
            </span>
            <span className="grid h-8 w-8 place-items-center rounded-[8px] bg-[#fffdf8]" style={{ color: palette.deep }}>
              <ChevronDown size={18} className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
            </span>
          </button>
        </header>

        <div id={`${id}-body`} className={`${open ? "flex" : "hidden"} kz-fade-in flex-1 flex-col sm:flex`}>
          {/* One line each, the same three on every panel */}
          <div className="px-5 pt-4 text-[1rem] leading-snug">
            <p className="text-[1.15rem] font-bold tabular-nums">
              {count} {meetups.length === 1 && total === 1 ? "meetup" : "meetups"}
            </p>
            <p className="mt-1 truncate" title={cities.join(", ")}>
              {cityLine}
            </p>
            <p className="mt-0.5 truncate" title={rcLine}>
              {rcLine}
            </p>
          </div>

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

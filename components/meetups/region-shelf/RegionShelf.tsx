"use client";

import { memo, useEffect, useMemo, useState, type ReactNode } from "react";
import { Search, X } from "lucide-react";
import { fetchCouncil, getCachedCouncil, type CouncilRow, type MeetupRow } from "@/lib/content/api";
import { stateKey } from "@/lib/meetups/meetups";
import { REGIONS, type Region } from "@/lib/portal/regions";
import { Gamosa } from "@/components/kz/Motifs";
import RegionPanel from "./RegionPanel";
import RouteStrip from "./RouteStrip";
import { byDate, citiesOf, matches, meetupKey, rcsFor, regionName, regionOf, tidy } from "./utils";

/*
 * Every meetup, filed by region (moved here from the gallery's Meetups tab).
 *
 * Calm on purpose: four plain figures (the
 * house's meetup numbers), and below it a plain grid of regions. Each region
 * has one colour, taken from its own illustration (components/meetups/
 * regionColors.ts): the illustration heads the panel with the name plate in
 * that colour, three facts follow (meetups, cities, RCs), then its deck of
 * tickets in the same colour. Panels are flat.
 *
 * On a phone nine full panels ran to about 7,000 px, so there each region
 * folds into a strip of its own illustration; one is open at a time.
 * Tapping a ticket turns it over to its Instagram post (see RegionDeck);
 * there is no pop-up.
 */

function RegionShelf({
  rows,
  tenure,
  picker,
  loading,
  pinKeys,
  onShowOnMap,
}: {
  rows: MeetupRow[];
  /** The council year `rows` is narrowed to, or null for every meetup. */
  tenure: string | null;
  /** The council-year choice, set beside the search. */
  picker: ReactNode;
  loading: boolean;
  /** Keys of the meetups the map can show; only those get "Show on the map". */
  pinKeys: Set<string>;
  onShowOnMap: (key: string) => void;
}) {
  const [query, setQuery] = useState("");
  /** The region unfolded on a phone: null until the visitor picks (the first is open), "none" once they fold it away. */
  const [picked, setPicked] = useState<Region | "none" | null>(null);
  const [council, setCouncil] = useState<CouncilRow[]>(() => getCachedCouncil() || []);
  const rcs = useMemo(() => rcsFor(council, tenure), [council, tenure]);

  useEffect(() => {
    let alive = true;
    fetchCouncil()
      .then((r) => alive && setCouncil(r))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const q = query.trim().toLowerCase();

  // Regions with the most meetups first; "Elsewhere" always last.
  const regions = useMemo(() => {
    const groups = new Map<Region, MeetupRow[]>();
    for (const m of rows) {
      if (!tidy(m.Venue) && !tidy(m.Date)) continue;
      const r = regionOf(m);
      const list = groups.get(r) ?? [];
      list.push(m);
      groups.set(r, list);
    }
    return [...groups.entries()]
      .map(([region, all]) => ({ region, all: [...all].sort(byDate), cities: citiesOf(all) }))
      .sort((a, b) => (a.region === "Other" ? 1 : b.region === "Other" ? -1 : b.all.length - a.all.length || REGIONS.indexOf(a.region) - REGIONS.indexOf(b.region)));
  }, [rows]);

  const stats = useMemo(() => {
    const all = regions.flatMap((g) => g.all);
    return {
      meetups: all.length,
      cities: citiesOf(all).length,
      states: new Set(all.map((m) => tidy(m.State)).filter(Boolean).map(stateKey)).size,
      regions: regions.filter((g) => g.region !== "Other").length,
    };
  }, [regions]);

  const shown = useMemo(
    () =>
      regions
        .map((g) => {
          // A search for the region itself keeps its whole deck.
          const regionHit = q && regionName(g.region).toLowerCase().includes(q);
          return { ...g, meetups: regionHit ? g.all : g.all.filter((m) => matches(m, q)) };
        })
        .filter((g) => g.meetups.length > 0),
    [regions, q],
  );
  const total = shown.reduce((n, g) => n + g.meetups.length, 0);
  const waiting = loading && !rows.length;
  // A region folded away by a search gives way to the first that matched.
  const openRegion =
    picked === "none" ? null : picked && shown.some((g) => g.region === picked) ? picked : shown[0]?.region ?? null;

  /** Only meetups the map can place get "Show on the map". */
  const showOnMap = (m: MeetupRow) => {
    const key = meetupKey(m);
    return pinKeys.has(key) ? () => onShowOnMap(key) : undefined;
  };

  return (
    <>
      {/* isolate: a thrown ticket flies over the neighbouring panels but stays under the site header. */}
      {/* content-visibility: it is far below the map, so the browser leaves drawing it until you scroll near. */}
      <section id="regions" aria-labelledby="regions-title" className="[content-visibility:auto] [contain-intrinsic-size:auto_1000px] relative isolate scroll-mt-20 overflow-x-clip bg-[#f5e9cf]">
        <Gamosa thin />
        <div className="mx-auto max-w-[90rem] px-4 pb-20 pt-14 sm:px-8 md:px-12 md:pb-28 md:pt-20">
          <div className="max-w-2xl">
            <h2 id="regions-title" className="kz-h2 text-[clamp(2rem,4vw,3.2rem)]">
              Every meetup, by region
            </h2>
            <p className="kz-lead mt-3 text-[#5e4a35]">Each region keeps its meetups as a pile of tickets, newest on top. Flick a ticket aside, or use the arrows, for the next one. Tap a ticket to see its Instagram post.</p>
          </div>

          <RouteStrip stats={stats} loading={waiting} />

          {/* One search and one council-year choice, for the decks below */}
          <div className="mt-12 flex flex-col items-start gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
            <label className="relative block w-full sm:max-w-[24rem]">
              <span className="sr-only">Search meetups by city, venue, host or region</span>
              <Search size={17} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#5e4a35]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Find a city, venue or host"
                className="h-12 w-full rounded-[10px] border border-[#1c130c]/30 bg-[#fffaf0] pl-11 pr-11 text-[1rem] outline-none transition-colors placeholder:text-[#5e4a35]/75 focus:border-[#1c130c] [&::-webkit-search-cancel-button]:hidden"
              />
              {query && (
                <button type="button" aria-label="Clear search" onClick={() => setQuery("")} className="kz-focus absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-[8px] text-[#5e4a35] hover:bg-[#1c130c]/5">
                  <X size={15} />
                </button>
              )}
            </label>
            {picker}
            <p aria-live="polite" className={q ? "text-[0.92rem] text-[#5e4a35]" : "sr-only"}>
              {q ? `${total} ${total === 1 ? "meetup" : "meetups"} in ${shown.length} ${shown.length === 1 ? "region" : "regions"}` : ""}
            </p>
          </div>

          {waiting ? (
            <ul className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-6 xl:grid-cols-3 xl:gap-8">
              {Array.from({ length: 3 }).map((_, i) => (
                <li key={i} className="h-20 animate-pulse rounded-2xl bg-[#fbf1d8] sm:h-[36rem]" />
              ))}
            </ul>
          ) : shown.length ? (
            <ul className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-6 xl:grid-cols-3 xl:gap-8">
              {shown.map((g) => (
                <RegionPanel
                  key={g.region}
                  region={g.region}
                  meetups={g.meetups}
                  total={g.all.length}
                  cities={g.cities}
                  rc={rcs[g.region]}
                  open={openRegion === g.region}
                  onToggle={() => setPicked(openRegion === g.region ? "none" : g.region)}
                  onShowOnMap={showOnMap}
                />
              ))}
            </ul>
          ) : (
            <div className="mx-auto mt-10 max-w-lg rounded-xl border border-dashed border-[#1c130c]/35 bg-[#fffaf0] p-8 text-center">
              <p className="kz-h3">No meetups match that</p>
              <p className="mt-2 text-[#5e4a35]">Try a city or a state, or clear the search to see every region.</p>
              <button type="button" onClick={() => setQuery("")} className="kz-btn kz-btn--sm kz-focus mt-5 bg-[#1c130c] text-[#f6b51e]">
                Clear the search
              </button>
            </div>
          )}
        </div>
      </section>
    </>
  );
}

/** Memoised: a press on the map must not rebuild 130 tickets. */
export default memo(RegionShelf);

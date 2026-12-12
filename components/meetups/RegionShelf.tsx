"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Search, X } from "lucide-react";
import { fetchCouncil, getCachedCouncil, type CouncilRow, type MeetupRow } from "@/lib/content/api";
import { meetupHosts, parseMeetupDate, placeKey, stateKey } from "@/lib/meetups/meetups";
import { REGIONS, toRegion, type Region } from "@/lib/portal/regions";
import { joinNames } from "@/lib/council/rcs";
import { regionFromRole, tenureLabel, tenureOf, tenures } from "@/lib/council/council";
import { Gamosa } from "@/components/kz/Motifs";
import { REGION_THEMES, regionImage } from "@/components/portal/home/RegionArt";
import { regionPalette } from "@/components/meetups/regionColors";
import RegionDeck from "@/components/meetups/region-deck/RegionDeck";

/*
 * Every meetup, filed by region (moved here from the gallery's Meetups tab).
 *
 * One strong moment, then calm: a railway route strip with four stops (the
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

const tidy = (s: string | undefined) => (s ?? "").replace(/\s+/g, " ").trim();
/** The same key lib/meetups gives a map pin, so a ticket can find its pin. */
export const meetupKey = (m: MeetupRow) => `${tidy(m.Date)}|${tidy(m.Venue)}`;

const regionOf = (m: MeetupRow): Region => toRegion(m.Region) || "Other";
const regionName = (r: Region) => (r === "Other" ? "Elsewhere" : r);
const regionSlug = (r: Region) => `region-${r.toLowerCase()}`;

/** Station boards carry the name in Hindi above the English. */
const HINDI: Record<Region, string> = {
  Bengaluru: "बेंगलुरु",
  Chandigarh: "चंडीगढ़",
  Chennai: "चेन्नई",
  Delhi: "दिल्ली",
  Hyderabad: "हैदराबाद",
  Kolkata: "कोलकाता",
  Lucknow: "लखनऊ",
  Mumbai: "मुंबई",
  Patna: "पटना",
  Other: "अन्य",
};

type RcEntry = { names: string[]; tenure: string | null };

/**
 * Each region's RCs from the newest council that has one for it. A new
 * council often names its RCs late; until then the last ones are shown with
 * their year, which beats a board of "to be announced".
 */
function rcsFor(rows: CouncilRow[]): Partial<Record<Region, RcEntry>> {
  const current = tenures(rows)[0] ?? null;
  const best = new Map<Region, { tenure: string; names: string[] }>();
  for (const row of rows) {
    const region = regionFromRole(row.Role || "");
    const name = (row.Name || "").trim();
    if (!region || !name) continue;
    const t = tenureOf(row);
    const hit = best.get(region);
    if (!hit || t > hit.tenure) best.set(region, { tenure: t, names: [name] });
    else if (t === hit.tenure && !hit.names.includes(name)) hit.names.push(name);
  }
  const out: Partial<Record<Region, RcEntry>> = {};
  for (const [region, v] of best) out[region] = { names: v.names, tenure: v.tenure === current ? null : v.tenure };
  return out;
}

/** Newest first, with undated ones at the bottom of the pile. */
const byDate = (a: MeetupRow, b: MeetupRow) => (parseMeetupDate(b.Date)?.getTime() ?? -Infinity) - (parseMeetupDate(a.Date)?.getTime() ?? -Infinity);

/** Distinct cities, busiest first, spelled as the sheet first spells them. */
function citiesOf(list: MeetupRow[]): string[] {
  const seen = new Map<string, { name: string; n: number }>();
  for (const m of list) {
    const name = tidy(m.City);
    if (!name) continue;
    const k = placeKey(name);
    const hit = seen.get(k);
    if (hit) hit.n++;
    else seen.set(k, { name, n: 1 });
  }
  return [...seen.values()].sort((a, b) => b.n - a.n || a.name.localeCompare(b.name)).map((c) => c.name);
}

function matches(m: MeetupRow, q: string) {
  if (!q) return true;
  const hay = [m.Venue, m.City, m.District, m.State, m.Region, m.Date, ...meetupHosts(m)].join(" ").toLowerCase();
  return q
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => hay.includes(w));
}

export default function RegionShelf({
  rows,
  loading,
  pinKeys,
  onShowOnMap,
}: {
  rows: MeetupRow[];
  loading: boolean;
  /** Keys of the meetups the map can show; only those get "Show on the map". */
  pinKeys: Set<string>;
  onShowOnMap: (key: string) => void;
}) {
  const [query, setQuery] = useState("");
  /** The region unfolded on a phone: null until the visitor picks (the first is open), "none" once they fold it away. */
  const [picked, setPicked] = useState<Region | "none" | null>(null);
  const [rcs, setRcs] = useState(() => rcsFor(getCachedCouncil() || []));

  useEffect(() => {
    let alive = true;
    fetchCouncil()
      .then((r) => alive && setRcs(rcsFor(r)))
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
      <section id="regions" aria-labelledby="regions-title" className="relative isolate scroll-mt-20 overflow-x-clip bg-[#f5e9cf]">
        <Gamosa thin />
        <div className="mx-auto max-w-[90rem] px-4 pb-20 pt-14 sm:px-8 md:px-12 md:pb-28 md:pt-20">
          <div className="max-w-2xl">
            <h2 id="regions-title" className="kz-h2 text-[clamp(2rem,4vw,3.2rem)]">
              Every meetup, by region
            </h2>
            <p className="kz-lead mt-3 text-[#5e4a35]">Each region keeps its meetups as a pile of tickets, newest on top. Flick a ticket aside, or use the arrows, for the next one. Tap a ticket to see its Instagram post.</p>
          </div>

          <RouteStrip stats={stats} loading={waiting} />

          {/* One search, for the decks below */}
          <div className="mt-14 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <label className="relative block w-full sm:max-w-[24rem]">
              <span className="sr-only">Search meetups by city, venue, host or region</span>
              <Search size={17} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#5e4a35]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Find a city, venue or host"
                className="h-12 w-full rounded-full border border-[#1c130c]/30 bg-[#fffaf0] pl-11 pr-11 text-[1rem] outline-none transition-colors placeholder:text-[#5e4a35]/75 focus:border-[#1c130c] [&::-webkit-search-cancel-button]:hidden"
              />
              {query && (
                <button type="button" aria-label="Clear search" onClick={() => setQuery("")} className="kz-focus absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-[#5e4a35] hover:bg-[#1c130c]/5">
                  <X size={15} />
                </button>
              )}
            </label>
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

/**
 * The house's numbers as four stops on a railway line: a pair of rails with
 * sleepers, a station marker on the track, and the station's board under it.
 * Four facts and nothing else (Miller); the same four on every screen size.
 */
function RouteStrip({ stats, loading }: { stats: { meetups: number; cities: number; states: number; regions: number }; loading: boolean }) {
  const stops = [
    { n: stats.meetups, en: "Meetups", hi: "मिलन" },
    { n: stats.cities, en: "Cities", hi: "शहर" },
    { n: stats.states, en: "States", hi: "राज्य" },
    { n: stats.regions, en: "Regions", hi: "क्षेत्र" },
  ];
  return (
    <div className="relative mt-10 sm:mt-12">
      {/* the line: two rails and their sleepers, all one CSS background */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-[9px] h-[14px]"
        style={{
          backgroundImage:
            "linear-gradient(#1c130c,#1c130c), linear-gradient(#1c130c,#1c130c), repeating-linear-gradient(90deg, #9c5d14 0 4px, transparent 4px 13px)",
          backgroundSize: "100% 2px, 100% 2px, 100% 100%",
          backgroundPosition: "0 2px, 0 10px, 0 0",
          backgroundRepeat: "no-repeat",
        }}
      />
      <dl className="relative grid grid-cols-4 gap-2 sm:gap-6">
        {stops.map((s) => (
          <div key={s.en} className="flex flex-col items-center text-center">
            {/* station marker on the track */}
            <span aria-hidden="true" className="h-8 w-8 rounded-full border-[3px] border-[#1c130c] bg-[#f6b51e] ring-4 ring-[#f5e9cf]" />
            <span aria-hidden="true" className="h-3 w-[3px] bg-[#1c130c]" />
            {/* the station board */}
            <div className="flex w-full max-w-[11rem] flex-col-reverse rounded-[4px] border-2 border-[#1c130c] bg-[#f6c453] px-1.5 pb-2 pt-1.5 sm:px-3">
              <dt>
                <span lang="hi" className="block text-[0.72rem] leading-tight text-[#1c130c]/75 sm:text-[0.85rem]">
                  {s.hi}
                </span>
                <span className="kz-label block text-[0.58rem] tracking-[0.1em] text-[#1c130c] sm:text-[0.72rem]">{s.en}</span>
              </dt>
              <dd className="kz-display text-[clamp(1.6rem,6vw,3rem)] leading-none tabular-nums text-[#1c130c]">{loading ? "—" : s.n}</dd>
            </div>
          </div>
        ))}
      </dl>
    </div>
  );
}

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
function RegionPanel({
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

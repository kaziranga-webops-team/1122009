"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import KzHeader from "@/components/kz/header/KzHeader";
import KzFooter from "@/components/kz/KzFooter";
import Ambient from "@/components/kz/Ambient";
import IndiaMeetupMap from "@/components/meetups/india-map/IndiaMeetupMap";
import type { MapSelection, Spotlight } from "@/components/meetups/india-map/types";
import MeetupCard from "@/components/meetups/MeetupCard";
import TenurePicker from "@/components/meetups/TenurePicker";
import RegionShelf from "@/components/meetups/region-shelf/RegionShelf";
import { fetchMeetups, getCachedMeetups, type MeetupRow } from "@/lib/content/api";
import { byState, isUpcoming, meetupTenure, newestFirst, placeKey, stateKey, toMeetupPins, unplaced } from "@/lib/meetups/meetups";
import CityList from "./CityList";
import { panelSwap } from "./constants";
import Credits from "./Credits";
import HostBand from "./HostBand";
import IndiaHead from "./IndiaHead";
import LatestScreen from "./LatestScreen";
import StateChips from "./StateChips";
import StateHead from "./StateHead";
import { slug } from "./utils";

/**
 * The meetups page is one open sea with India on it. The first screen is the
 * map and its caption — nothing to scroll past to reach it — and the caption
 * turns into the chosen state when a state is picked. A meetup chosen on the
 * map takes the place of the list beside it (under it on a phone), never a
 * card on top of the map. Below the shoreline,
 * every meetup filed by region as a deck of tickets (this used to be the
 * gallery's Meetups tab).
 */
export default function MeetupsPage({ initial = [] }: { initial?: MeetupRow[] }) {
  const [allRows, setRows] = useState<MeetupRow[]>(() => getCachedMeetups() || []);
  const [loading, setLoading] = useState(allRows.length === 0);
  /** One council's year, or null for every meetup. */
  const [tenure, setTenure] = useState<string | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const [highlight, setHighlight] = useState<string | null>(null);
  const [spotlight, setSpotlight] = useState<Spotlight>(null);
  const [selected, setSelected] = useState<MapSelection | null>(null);
  const seaRef = useRef<HTMLElement>(null);
  const phonePanelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    // The rows that came with the page show first; the ones fetched after only
    // if they differ, for new rows rebuild the map and every ticket.
    const shown = getCachedMeetups() || initial;
    if (shown.length) {
      setRows(shown);
      setLoading(false);
    }
    fetchMeetups()
      .then((r) => alive && JSON.stringify(r) !== JSON.stringify(shown) && setRows(r))
      .catch(() => {})
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
    // Once: `initial` is what this page load brought.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tenureOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of allRows) {
      const t = meetupTenure(r.Date);
      if (t) counts.set(t, (counts.get(t) ?? 0) + 1);
    }
    return [...counts].map(([t, count]) => ({ tenure: t, count })).sort((a, b) => b.tenure.localeCompare(a.tenure));
  }, [allRows]);
  const rows = useMemo(() => (tenure ? allRows.filter((r) => meetupTenure(r.Date) === tenure) : allRows), [allRows, tenure]);

  const pins = useMemo(() => toMeetupPins(rows).sort(newestFirst), [rows]);
  const missing = useMemo(() => unplaced(rows).length, [rows]);
  const states = useMemo(() => byState(pins), [pins]);
  const cityCount = useMemo(() => new Set(pins.map((p) => `${stateKey(p.state)}|${placeKey(p.city)}`)).size, [pins]);

  // ?state=odisha opens the page on Odisha, so a state can be linked to from
  // an Instagram post. Written back with replaceState: zooming is not a page
  // change, and the back button should leave the page, not unzoom it.
  useEffect(() => {
    if (!states.length || focus) return;
    const want = new URLSearchParams(window.location.search).get("state");
    const hit = want && states.find((s) => slug(s.name) === want);
    if (hit) setFocus(hit.key);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [states.length]);

  const changeFocus = useCallback(
    (key: string | null) => {
      setFocus(key);
      const url = new URL(window.location.href);
      const name = key ? states.find((s) => s.key === key)?.name : null;
      if (name) url.searchParams.set("state", slug(name));
      else url.searchParams.delete("state");
      window.history.replaceState(window.history.state, "", url);
    },
    [states],
  );

  // Read when a year is picked, so the pickers below the map stay as they are while it is used.
  const focusRef = useRef({ focus, changeFocus });
  focusRef.current = { focus, changeFocus };
  const changeTenure = useCallback(
    (t: string | null) => {
      setTenure(t);
      setSelected(null);
      setHighlight(null);
      // A state this council never met in has nothing to show: back to all of India.
      const { focus, changeFocus } = focusRef.current;
      if (t && focus && !allRows.some((r) => meetupTenure(r.Date) === t && stateKey(r.State || "") === focus)) changeFocus(null);
    },
    [allRows],
  );
  const picker = (ground: "sea" | "paper", className?: string) => (
    <TenurePicker options={tenureOptions} total={allRows.length} value={tenure} onChange={changeTenure} ground={ground} className={className} />
  );

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const paperPicker = useMemo(() => picker("paper"), [tenureOptions, allRows.length, tenure, changeTenure]);

  const show = useCallback((key: string) => setSpotlight({ key, nonce: Date.now() }), []);
  const pinKeys = useMemo(() => new Set(pins.map((p) => p.key)), [pins]);

  /** From the poster strip: back up to the map, then open the meetup on it. */
  const showOnMap = useCallback(
    (key: string) => {
      seaRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      show(key);
    },
    [show],
  );

  const focusName = focus ? states.find((s) => s.key === focus)?.name ?? null : null;
  const focusPins = useMemo(() => (focus ? pins.filter((p) => stateKey(p.state) === focus) : []), [focus, pins]);
  /** The soonest meetup still to come, if one is planned. */
  const next = useMemo(
    () => pins.filter((p) => isUpcoming(p)).sort((a, b) => (a.time ?? 0) - (b.time ?? 0))[0] ?? null,
    [pins],
  );
  const activeKey = selected ? selected.pins[selected.index]?.key ?? null : null;

  // On a phone the card lands under the map, which can be off screen: bring
  // it up just far enough to read, once the list has made way for it.
  useEffect(() => {
    if (!activeKey || window.matchMedia("(min-width: 1024px)").matches) return;
    // After the list has gone and the card has come in (about 0.3 s).
    const t = window.setTimeout(() => {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      phonePanelRef.current?.querySelector("article")?.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
    }, 340);
    return () => window.clearTimeout(t);
  }, [activeKey]);

  const below = (
    <AnimatePresence mode="wait" initial={false}>
      {selected ? (
        <motion.div key="card" {...panelSwap}>
          <MeetupCard
            meetups={selected.pins}
            index={selected.index}
            onIndex={(i) => setSelected((s) => (s ? { ...s, index: i } : s))}
            onBack={() => setSelected(null)}
            backLabel={focusName ? `All meetups in ${focusName}` : "All states"}
            places={selected.places}
          />
        </motion.div>
      ) : (
        <motion.div key={focus ? "cities" : "states"} {...panelSwap}>
          {focus ? (
            <CityList pins={focusPins} name={focusName} onHover={setHighlight} onShow={show} />
          ) : (
            <StateChips states={states} loading={loading} onPick={changeFocus} />
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <div className="kz-font min-h-screen bg-[#f5e9cf] text-[#1c130c] selection:bg-[#c8102e]/20">
      <KzHeader ground="color" />
      <main>
        {/* ═══ The sea ═══ */}
        <section
          ref={seaRef}
          // overflow-clip, not hidden: hidden would make the section a scroll
          // container and stop the map below from sticking to the screen.
          className="kz-halftone relative isolate overflow-clip bg-[#2343b8] pt-[var(--kz-header-h)] text-[#f5e9cf]"
          style={{ ["--dot" as string]: "rgba(10,20,80,0.5)" }}
        >
          <Ambient birds={3} specks={0} seed={11} sky={[4, 28]} />

          {/* grid-cols-1 is not decoration: an implicit column sizes to its
              widest child, and the sideways chip row is very wide. */}
          <div className="mx-auto grid max-w-[90rem] grid-cols-1 px-4 sm:px-8 md:px-12 lg:min-h-[calc(100svh-var(--kz-header-h))] lg:grid-cols-[minmax(0,9fr)_minmax(0,15fr)] lg:gap-8">
            <div className="flex min-w-0 flex-col pt-10 lg:py-14">
              <AnimatePresence mode="wait" initial={false}>
                {focus ? (
                  <StateHead
                    key={focus}
                    name={focusName}
                    count={focusPins.length}
                    onBack={() => changeFocus(null)}
                  />
                ) : (
                  <IndiaHead
                    key="india"
                    meetups={pins.length}
                    cities={cityCount}
                    loading={loading}
                    next={next}
                    onShowNext={show}
                  />
                )}
              </AnimatePresence>

              {picker("sea", "mt-7 self-start")}

              <div className="mt-8 hidden min-h-0 flex-1 lg:block">{below}</div>
              <Credits className="mt-8 hidden lg:block" missing={missing} />
            </div>

            {/* On a laptop the map holds the screen from just under the
                navbar to the bottom edge and stays there while the state list
                beside it scrolls; it is never pushed down by a long list. */}
            <div className="-mx-4 flex min-w-0 items-center justify-center py-4 sm:mx-0 lg:sticky lg:top-[var(--kz-header-h)] lg:h-[calc(100svh-var(--kz-header-h))] lg:self-start lg:py-0">
              <IndiaMeetupMap
                pins={pins}
                focus={focus}
                onFocus={changeFocus}
                highlight={highlight}
                spotlight={spotlight}
                activeKey={activeKey}
                onOpen={setSelected}
                // As large as the screen allows: full width on a phone, and on
                // a laptop no taller than the viewport, so the whole of India
                // is in view with the caption beside it.
                className="w-full lg:w-[min(100%,calc((100svh-var(--kz-header-h)-1.5rem)*0.893))]"
              />
            </div>

            <div ref={phonePanelRef} className="pb-6 lg:hidden">
              {below}
              <Credits className="mt-8" missing={missing} />
            </div>
          </div>

          {/* The shoreline: the sea ends in a wave, not a ruled edge. */}
          <svg aria-hidden="true" viewBox="0 0 1440 40" preserveAspectRatio="none" className="relative -mb-px block h-6 w-full sm:h-10">
            <path d="M0 40V24c120-16 240-16 360 0s240 16 360 0 240-16 360 0 240 16 360 0V40z" fill="#1c130c" />
          </svg>
        </section>

        <LatestScreen key={tenure ?? "all"} pins={pins} onShowOnMap={showOnMap} />
        <RegionShelf rows={rows} tenure={tenure} picker={paperPicker} loading={loading} pinKeys={pinKeys} onShowOnMap={showOnMap} />
        <HostBand />
      </main>
      <KzFooter under="#c8102e" />
    </div>
  );
}

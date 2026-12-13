"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight, CalendarDays, MapPin } from "lucide-react";
import KzHeader, { JOIN_URL } from "@/components/kz/KzHeader";
import KzFooter from "@/components/kz/KzFooter";
import Ambient from "@/components/kz/Ambient";
import IndiaMeetupMap from "@/components/meetups/india-map/IndiaMeetupMap";
import { LAND_CAP } from "@/components/meetups/india-map/constants";
import type { MapSelection, Spotlight } from "@/components/meetups/india-map/types";
import { LAND_GRADIENT, landFill } from "@/components/meetups/india-map/utils";
import MeetupCard from "@/components/meetups/MeetupCard";
import RegionShelf from "@/components/meetups/region-shelf/RegionShelf";
import { fetchMeetups, getCachedMeetups, type MeetupRow } from "@/lib/content/api";
import {
  byCity,
  byState,
  formatMeetupDate,
  isUpcoming,
  newestFirst,
  placeKey,
  stateKey,
  toMeetupPins,
  unplaced,
  type MeetupPin,
} from "@/lib/meetups/meetups";

const SOFT = [0.22, 1, 0.36, 1] as const;

/** "Uttar Pradesh" -> "uttar-pradesh", for ?state= links people can read. */
const slug = (s: string) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "");

type States = ReturnType<typeof byState>;

/**
 * The meetups page is one open sea with India on it. The first screen is the
 * map and its caption — nothing to scroll past to reach it — and the caption
 * turns into the chosen state when a state is picked. A meetup chosen on the
 * map takes the place of the list beside it (under it on a phone), never a
 * card on top of the map. Below the shoreline,
 * every meetup filed by region as a deck of tickets (this used to be the
 * gallery's Meetups tab).
 */
export default function MeetupsPage() {
  const [rows, setRows] = useState<MeetupRow[]>(() => getCachedMeetups() || []);
  const [loading, setLoading] = useState(rows.length === 0);
  const [focus, setFocus] = useState<string | null>(null);
  const [highlight, setHighlight] = useState<string | null>(null);
  const [spotlight, setSpotlight] = useState<Spotlight>(null);
  const [selected, setSelected] = useState<MapSelection | null>(null);
  const seaRef = useRef<HTMLElement>(null);
  const phonePanelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    fetchMeetups()
      .then((r) => alive && setRows(r))
      .catch(() => {})
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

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
          <svg aria-hidden="true" viewBox="0 0 1440 40" preserveAspectRatio="none" className="relative block h-6 w-full sm:h-10">
            <path d="M0 40V24c120-16 240-16 360 0s240 16 360 0 240-16 360 0 240 16 360 0V40z" fill="#f5e9cf" />
          </svg>
        </section>

        <RegionShelf rows={rows} loading={loading} pinKeys={pinKeys} onShowOnMap={showOnMap} />
        <HostBand />
      </main>
      <KzFooter />
    </div>
  );
}

/* ═══ Captions ════════════════════════════════════════════════════════ */

const swap = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
  transition: { duration: 0.35, ease: SOFT },
};

/** The list and the card trade places quickly: it is routine, not a scene change. */
const panelSwap = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, transition: { duration: 0.1 } },
  transition: { duration: 0.2, ease: SOFT },
};

/** The headline carries the numbers: a sentence, not a row of counters. */
function IndiaHead({
  meetups,
  cities,
  loading,
  next,
  onShowNext,
}: {
  meetups: number;
  cities: number;
  loading: boolean;
  /** The next meetup on the calendar, if any. */
  next: MeetupPin | null;
  onShowNext: (key: string) => void;
}) {
  const ready = !loading || meetups > 0;
  return (
    <motion.div {...swap}>
      <h1 className="kz-display kz-offset text-[clamp(2.6rem,4.6vw,4.8rem)] text-[#f6b51e]" style={{ ["--offset" as string]: "#e2387a" }}>
        {ready && cities ? (
          <>
            We&rsquo;ve met up in <span className="whitespace-nowrap">{cities} cities</span>
          </>
        ) : (
          "We meet up all over India"
        )}
        <span className="text-[#f5e9cf]">.</span>
      </h1>
      {next && (
        <button
          type="button"
          onClick={() => onShowNext(next.key)}
          className="kz-focus group mt-6 inline-flex min-h-11 max-w-full items-center gap-3 rounded-full bg-[#f6b51e] py-2 pl-3 pr-4 text-left text-[#1c130c] transition-colors hover:bg-[#f5e9cf]"
        >
          <CalendarDays size={17} className="shrink-0" />
          <span className="min-w-0 truncate text-[0.9rem]">
            <span className="font-bold">Next meetup:</span> {next.city || next.venue} · {formatMeetupDate(next.date)}
          </span>
          <ArrowRight size={15} className="shrink-0 transition-transform group-hover:translate-x-0.5" />
        </button>
      )}
    </motion.div>
  );
}

function StateHead({
  name,
  count,
  onBack,
}: {
  name: string | null;
  count: number;
  onBack: () => void;
}) {
  return (
    <motion.div {...swap}>
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 font-semibold text-[#f6b51e] transition-colors hover:text-[#f5e9cf]"
      >
        <ArrowLeft size={14} /> All of India
      </button>
      <h1 className="kz-display kz-offset mt-4 text-[clamp(2.6rem,4.6vw,4.8rem)] text-[#f6b51e]" style={{ ["--offset" as string]: "#e2387a" }}>
        {name ?? "This state"}
        <span className="text-[#f5e9cf]">.</span>
      </h1>
      {!count && (
        <p className="kz-lead mt-5 max-w-md text-[#f5e9cf]/90">No meetups here yet. If you live here, yours could be the first pin.</p>
      )}
    </motion.div>
  );
}

/* ═══ Under the caption ═══════════════════════════════════════════════ */

/** Chips, tinted with the state's own colour on the map, so the list doubles
 *  as the map's key. A sideways row on a phone, wrapped on a laptop. */
function StateChips({ states, loading, onPick }: { states: States; loading: boolean; onPick: (key: string) => void }) {
  return (
    <div>
      {/* The chips are tinted like the map, so their key sits with them. */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="text-[0.95rem] text-[#f5e9cf]/80">Pick a state</p>
        <p className="flex items-center gap-2 text-[0.72rem] font-semibold tabular-nums text-[#f5e9cf]/80">
          <span>Meetups</span>
          <span>1</span>
          <span aria-hidden="true" className="h-2 w-20 rounded-full" style={{ background: LAND_GRADIENT }} />
          <span>{LAND_CAP}+</span>
        </p>
      </div>
      <ul className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
        {loading && states.length === 0
          ? Array.from({ length: 8 }).map((_, i) => (
              <li key={i} className="h-9 w-28 shrink-0 animate-pulse rounded-full bg-[#f5e9cf]/20" />
            ))
          : states.map((s) => (
              <li key={s.key} className="shrink-0">
                <button
                  type="button"
                  onClick={() => onPick(s.key)}
                  className="group inline-flex min-h-9 items-center gap-2 rounded-full bg-[#fffaf0] py-1.5 pl-2 pr-3 text-[0.82rem] font-semibold text-[#1c130c] transition-colors hover:bg-[#f6b51e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f6b51e]"
                >
                  <span className="h-4 w-4 rounded-full ring-1 ring-[#1c130c]/15" style={{ background: landFill(s.items.length) }} />
                  {s.name}
                  <span className="tabular-nums text-[#5e4a35]">{s.items.length}</span>
                </button>
              </li>
            ))}
      </ul>
    </div>
  );
}

function CityList({
  pins,
  name,
  onHover,
  onShow,
}: {
  pins: MeetupPin[];
  name: string | null;
  onHover: (key: string | null) => void;
  onShow: (key: string) => void;
}) {
  if (!pins.length) {
    return (
      <a href={JOIN_URL} target="_blank" rel="noopener noreferrer" className="kz-btn kz-btn--sm bg-[#f6b51e] text-[#1c130c]">
        Join the house <ArrowRight size={15} />
      </a>
    );
  }
  const cities = byCity(pins);
  return (
    <div
      aria-label={`Meetups in ${name ?? "this state"}`}
      // On a laptop the list scrolls inside the first screen, so the map
      // never moves while it is being read.
      className="rounded-xl bg-[#fffaf0] p-2 text-[#1c130c] lg:max-h-[min(40vh,26rem)] lg:overflow-y-auto"
    >
      {cities.map((c) => (
        <section key={c.key} className="px-2 py-2">
          <h2 className="flex items-center gap-2 pb-1">
            <MapPin size={13} className="text-[#c8102e]" />
            <span className="kz-h3 text-[0.74rem]">{c.name}</span>
            <span className="ml-auto text-[0.74rem] font-bold tabular-nums text-[#5e4a35]">{c.items.length}</span>
          </h2>
          <ul>
            {[...c.items].sort(newestFirst).map((m) => (
              <li key={m.key}>
                <button
                  type="button"
                  onPointerEnter={() => onHover(m.key)}
                  onPointerLeave={() => onHover(null)}
                  onFocus={() => onHover(m.key)}
                  onBlur={() => onHover(null)}
                  onClick={() => onShow(m.key)}
                  className="group flex w-full items-baseline gap-3 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-[#f6b51e]/40"
                >
                  <span className="kz-sign w-[5.4rem] shrink-0 text-[0.72rem] tabular-nums text-[#c8102e]">
                    {formatMeetupDate(m.date)}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[0.88rem] font-semibold">{m.venue}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Credits({ className = "", missing }: { className?: string; missing: number }) {
  const link = "underline decoration-[#f5e9cf]/40 underline-offset-2 hover:decoration-[#f5e9cf]";
  return (
    <p className={`max-w-md text-[0.7rem] leading-relaxed text-[#f5e9cf]/70 ${className}`}>
      {missing > 0 && (
        <>
          {missing} meetup{missing === 1 ? " has" : "s have"} no location yet and {missing === 1 ? "is" : "are"} not shown.{" "}
        </>
      )}
      Boundaries:{" "}
      <a href="https://github.com/datameet/maps" target="_blank" rel="noopener noreferrer" className={link}>
        DataMeet India
      </a>{" "}
      (CC BY 4.0, CC BY 2.5 IN), as per the Survey of India. Locations ©{" "}
      <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className={link}>
        OpenStreetMap contributors
      </a>
      .
    </p>
  );
}

/* ═══ Closing band ════════════════════════════════════════════════════ */

function HostBand() {
  return (
    <section className="kz-cloth bg-[#c8102e] text-[#f5e9cf]">
      <div className="mx-auto flex max-w-[90rem] flex-col items-start gap-8 px-5 py-16 sm:px-8 md:flex-row md:items-end md:justify-between md:px-12 md:py-20">
        <div>
          <h2 className="kz-h2 kz-offset max-w-[14ch] text-[#f6b51e]" style={{ ["--offset" as string]: "#1c130c" }}>Put your city on the map</h2>
          <p className="kz-lead mt-5 max-w-xl text-[#f5e9cf]/90">
            Every pin above started with one member asking who else lived nearby. Join the house and start the next one.
          </p>
        </div>
        <a href={JOIN_URL} target="_blank" rel="noopener noreferrer" className="kz-btn kz-focus shrink-0 bg-[#f6b51e] text-[#1c130c]">
          Join the house <ArrowRight size={18} />
        </a>
      </div>
    </section>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { Loader2 } from "lucide-react";
import { stateKey, type MeetupPin } from "@/lib/meetups/meetups";
import { FLIGHT_FEATHER, H, HOME, W } from "@/components/meetups/india-map/constants";
import MapChrome from "@/components/meetups/india-map/MapChrome";
import MapMarkers from "@/components/meetups/india-map/MapMarkers";
import MapPicture, { LiftedState } from "@/components/meetups/india-map/MapPicture";
import type { MapSelection, Spotlight } from "@/components/meetups/india-map/types";
import { useDistricts } from "@/components/meetups/india-map/useDistricts";
import { useMapFlight } from "@/components/meetups/india-map/useMapFlight";
import { useMapGeometry } from "@/components/meetups/india-map/useMapGeometry";
import { useMapLayers } from "@/components/meetups/india-map/useMapLayers";
import { useStageWidth } from "@/components/meetups/india-map/useStageWidth";
import { clusterTitle, viewFor } from "@/components/meetups/india-map/utils";

// ─────────────────────────────────────────────────────────────────────────────
// India, then one state. Two levels on purpose: past a state the districts
// are context, not destinations — nobody needs to zoom into Agra district to
// find the one pin in it.
//
// The geography is SVG in a fixed 1000-wide coordinate space. The pins and
// labels are HTML laid over it at the same percentages, which is what keeps a
// pin 30 px tall at every zoom and on every screen while the land underneath
// scales.
//
// The map shows no card of its own. A card on top of the map hid half of a
// zoomed-in state, so a chosen marker is handed to the page (onOpen), which
// shows the meetup beside the map on a laptop and under it on a phone.
// ─────────────────────────────────────────────────────────────────────────────

/** One drawn picture on its own sheet, so a zoom can move it without redrawing it. */
const LAYER = "absolute inset-0 will-change-transform";
const HIDDEN = { visibility: "hidden", opacity: 0 } as const;
const NO_HOVER = () => {};

export default function IndiaMeetupMap({
  pins,
  focus,
  onFocus,
  highlight,
  spotlight,
  activeKey = null,
  onOpen,
  className = "",
}: {
  pins: MeetupPin[];
  /** stateKey of the state in view, or null for all of India. */
  focus: string | null;
  onFocus: (key: string | null) => void;
  /** A meetup key whose marker should lift — the list beside the map hovering it. */
  highlight?: string | null;
  /** Open this meetup's card, zooming to its state first if need be. */
  spotlight?: Spotlight;
  /** The meetup the page is showing; its marker stays lifted and the rest step back. */
  activeKey?: string | null;
  /** A marker was chosen (or put away, with null). */
  onOpen: (selection: MapSelection | null) => void;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);

  const { geo, failed } = useMapGeometry();
  const stageW = useStageWidth(stageRef);
  const { countByState, focusShape, target, clusters, newestKey } = useMapLayers({
    pins,
    focus,
    geo,
    stageW,
  });
  const { layer, leaving, moving } = useMapFlight({ focus, target, ready: !!geo, reduce });
  const focusDistricts = useDistricts({ focus, settled: !moving, geo, pins });
  const flown = useRef(false);
  if (focus) flown.current = true;

  const indiaRef = useMemo(() => layer("", HOME), [layer]);
  /** The states with a picture of their own: the one in view, and the one just left. */
  const pictures = useMemo(
    () =>
      [leaving, focus]
        .filter((k, i, all): k is string => !!k && all.indexOf(k) === i)
        .flatMap((k) => geo?.states.find((s) => s.key === k) ?? [])
        .map((shape) => ({ shape, view: viewFor(shape.bounds) })),
    [leaving, focus, geo],
  );

  const [hoverState, setHoverState] = useState<string | null>(null);
  const [hoverDistrict, setHoverDistrict] = useState<string | null>(null);

  const pendingOpen = useRef<string | null>(null);
  // Read inside effects that must not re-run when the page re-renders.
  const onOpenRef = useRef(onOpen);
  onOpenRef.current = onOpen;

  // A card belongs to the view it was opened in.
  useEffect(() => {
    onOpenRef.current(null);
    setHoverDistrict(null);
  }, [focus]);

  // The list beside the map asks for a meetup by key.
  useEffect(() => {
    if (!spotlight) return;
    const pin = pins.find((p) => p.key === spotlight.key);
    if (!pin) return;
    pendingOpen.current = pin.key;
    if (stateKey(pin.state) !== focus) onFocus(stateKey(pin.state));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spotlight]);

  useEffect(() => {
    const key = pendingOpen.current;
    if (!key || moving) return;
    const g = clusters.find((c) => c.pins.some((p) => p.key === key));
    if (!g) return;
    // Not until its own state is in view: arriving there puts any open card away.
    if (stateKey(g.pins.find((p) => p.key === key)!.state) !== focus) return;
    pendingOpen.current = null;
    onOpenRef.current({
      title: clusterTitle(g, !focus),
      places: g.cities.map((c) => c.name),
      pins: g.pins,
      index: g.pins.findIndex((p) => p.key === key),
    });
  }, [clusters, moving, focus, spotlight]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (activeKey) onOpen(null);
      else if (focus) onFocus(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeKey, focus, onFocus, onOpen]);

  // ─── Presses and hovers, steady between renders so the pictures stay as drawn ───

  const now = useRef({ activeKey, focus, onFocus });
  now.current = { activeKey, focus, onFocus };
  const pick = useCallback((key: string) => now.current.onFocus(key), []);
  /** Open sea: put the card away, then step back out to India. */
  const toSea = useCallback(() => {
    if (now.current.activeKey) onOpenRef.current(null);
    else if (now.current.focus) now.current.onFocus(null);
  }, []);
  const putAway = useCallback(() => onOpenRef.current(null), []);
  const hoverOver = useCallback((key: string, over: boolean) => setHoverState((h) => (over ? key : h === key ? null : h)), []);
  const overDistrict = useCallback((name: string, over: boolean) => setHoverDistrict((h) => (over ? name : h === name ? null : h)), []);

  // ─── Render ────────────────────────────────────────────────────────

  return (
    <div
      ref={stageRef}
      // No box and no sea of its own: the page section is the sea, so India
      // sits in open water rather than in a framed chart.
      className={`kz-font relative select-none text-[#1c130c] ${className}`}
      style={{ aspectRatio: `${W} / ${H}` }}
    >
      {/* Lighter water behind the country, so India sits in a pool of light
          rather than flat on the page's blue. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[-6%] bg-[radial-gradient(closest-side,rgba(150,175,255,0.26),rgba(150,175,255,0.08)_60%,transparent)]"
      />
      {/* The land: India and the chosen state, each drawn once. A zoom slides
          and cross-fades the two pictures (useMapFlight); the
          frame around them is a little larger than the map and fades at its
          edges, so land sliding past sinks into the sea, and India at rest,
          which never reaches that far, looks the same with it or without. */}
      {geo && (
        <div className="pointer-events-none absolute inset-x-[-5%] inset-y-[-4%] overflow-hidden" style={moving ? FLIGHT_FEATHER : undefined}>
          <div className="pointer-events-auto absolute inset-x-[4.545%] inset-y-[3.704%]">
            <div ref={indiaRef} className={LAYER} style={focus && !moving ? HIDDEN : undefined}>
              <div className={focus || moving ? "pointer-events-none" : undefined}>
                <MapPicture
                  geo={geo}
                  view={HOME}
                  stageW={stageW}
                  state={null}
                  hot={focus ?? leaving ?? hoverState}
                  still={moving}
                  countByState={countByState}
                  onHover={hoverOver}
                  onPick={pick}
                  onSea={toSea}
                />
              </div>
            </div>
            {pictures.map(({ shape, view }) => (
              <div key={shape.key} ref={layer(shape.key, view)} className={`${LAYER} ${moving ? "pointer-events-none" : ""}`}>
                <MapPicture
                  geo={geo}
                  view={view}
                  stageW={stageW}
                  state={shape.key}
                  hollow={shape.key === focus && !moving}
                  hot={null}
                  still={moving}
                  countByState={countByState}
                  onHover={NO_HOVER}
                  onPick={pick}
                  onSea={toSea}
                />
                {shape.key === focus && !moving && (
                  <LiftedState view={view} stageW={stageW} shape={shape} districts={focusDistricts} hover={hoverDistrict} onHover={overDistrict} onPick={putAway} onSea={toSea} />
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ─── Markers, labels and the card: HTML over the SVG ─── */}
      <MapMarkers
        ready={!!geo}
        clusters={clusters}
        view={target}
        moving={moving}
        flown={flown.current}
        focus={focus}
        highlight={highlight}
        activeKey={activeKey}
        newestKey={newestKey}
        onOpen={onOpen}
      />

      {/* ─── Chrome ─── */}
      <MapChrome
        geo={geo}
        focus={focus}
        focusShape={focusShape}
        hoverState={hoverState}
        hoverDistrict={hoverDistrict}
        countByState={countByState}
        onFocus={onFocus}
      />

      {!geo && (
        <div className="absolute inset-0 grid place-items-center">
          {failed ? (
            <p className="kz-body max-w-xs px-6 text-center text-[#5e4a35]">
              The map could not load. Every meetup is still in the list.
            </p>
          ) : (
            <p className="inline-flex items-center gap-2 text-[0.85rem] font-semibold text-[#5e4a35]">
              <Loader2 size={16} className="animate-spin" /> Drawing India…
            </p>
          )}
        </div>
      )}
    </div>
  );
}

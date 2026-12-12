"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { Loader2 } from "lucide-react";
import { stateKey, type MeetupPin } from "@/lib/meetups/meetups";
import { H, W } from "@/components/meetups/india-map/constants";
import MapChrome from "@/components/meetups/india-map/MapChrome";
import MapLand from "@/components/meetups/india-map/MapLand";
import MapMarkers from "@/components/meetups/india-map/MapMarkers";
import type { MapSelection, Spotlight } from "@/components/meetups/india-map/types";
import { useMapCamera } from "@/components/meetups/india-map/useMapCamera";
import { useMapGeometry } from "@/components/meetups/india-map/useMapGeometry";
import { useMapLayers } from "@/components/meetups/india-map/useMapLayers";
import { useStageWidth } from "@/components/meetups/india-map/useStageWidth";
import { clusterTitle } from "@/components/meetups/india-map/utils";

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

  const { geo, districtsByState, failed } = useMapGeometry(focus);
  const stageW = useStageWidth(stageRef);
  const { countByState, focusShape, target, clusters, newestKey, focusDistricts } = useMapLayers({
    pins,
    focus,
    geo,
    districtsByState,
    stageW,
  });
  const { view, moving } = useMapCamera(target, reduce);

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
      {geo && (
        <MapLand
          geo={geo}
          view={view}
          stageW={stageW}
          moving={moving}
          focus={focus}
          focusShape={focusShape}
          focusDistricts={focusDistricts}
          countByState={countByState}
          hoverState={hoverState}
          setHoverState={setHoverState}
          hoverDistrict={hoverDistrict}
          setHoverDistrict={setHoverDistrict}
          activeKey={activeKey}
          onFocus={onFocus}
          onOpen={onOpen}
        />
      )}

      {/* ─── Markers, labels and the card: HTML over the SVG ─── */}
      <MapMarkers
        ready={!!geo}
        clusters={clusters}
        view={view}
        moving={moving}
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

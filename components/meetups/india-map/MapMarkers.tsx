"use client";

import { LIFT, W } from "@/components/meetups/india-map/constants";
import Pin from "@/components/meetups/india-map/Pin";
import type { Cluster, MapSelection, View } from "@/components/meetups/india-map/types";
import { clusterTitle, pct, toScreen } from "@/components/meetups/india-map/utils";

/**
 * Markers, labels and the card: HTML over the SVG, at the same percentages,
 * so a pin stays 30 px tall at every zoom while the land underneath scales.
 */
export default function MapMarkers({
  ready,
  clusters,
  view,
  moving,
  flown,
  focus,
  highlight,
  activeKey,
  newestKey,
  onOpen,
}: {
  /** The geography has loaded. */
  ready: boolean;
  clusters: Cluster[];
  /** Where the camera is going: the markers wait there and drop in as it lands. */
  view: View;
  moving: boolean;
  /** The camera has flown at least once, so a new set of markers waits for a landing. */
  flown: boolean;
  focus: string | null;
  highlight?: string | null;
  activeKey: string | null;
  newestKey: string | undefined;
  onOpen: (selection: MapSelection | null) => void;
}) {
  // ─── Choosing a marker ─────────────────────────────────────────────

  const select = (g: Cluster, index = 0) =>
    onOpen({ title: clusterTitle(g, !focus), places: g.cities.map((c) => c.name), pins: g.pins, index });

  /** Pins, labels and the card ride up with the lifted state. */
  const rise = focus ? LIFT : 0;
  /** The marker standing for the meetup on show, if any. */
  const activeCluster = activeKey ? clusters.find((c) => c.pins.some((p) => p.key === activeKey)) ?? null : null;

  return (
    <div className="pointer-events-none absolute inset-0">
      {/* The drop-in is a CSS animation, not framer-motion, for the reason
          app/template.tsx gives: a JS `initial={{ opacity: 0 }}` leaves the
          pins invisible whenever animation frames do not arrive (a tab
          opened in the background). A CSS one only plays them in. Keyed by
          view, so zooming drops in the new set. */}
      {ready &&
        clusters.map((g, i) => {
          const [x, y] = toScreen(view, g.x, g.y);
          const count = g.pins.length;
          const size = count >= 5 ? 34 : count >= 2 ? 29 : 24;
          const isOpen = activeCluster?.id === g.id;
          const lifted = isOpen || (highlight != null && g.pins.some((p) => p.key === highlight));
          // While a meetup is on show, the other markers step back so the
          // chosen one reads at a glance; they stay clickable.
          const dimmed = !!activeCluster && !isOpen && !lifted;
          const isNewest = g.pins.some((p) => p.key === newestKey);
          return (
              <div
                key={`${focus ?? "india"}:${g.id}`}
                className="kz-pin-drop absolute transition-opacity duration-200"
                style={{
                  ...pct(x, y),
                  opacity: dimmed ? 0.45 : 1,
                  zIndex: isOpen ? 30 : lifted ? 20 : 10,
                  marginTop: -rise,
                  ["--delay" as string]: `${(flown ? 0.7 : 0.35) + i * 0.012}s`,
                }}
              >
                <button
                  type="button"
                  aria-label={`${clusterTitle(g, !focus)}: ${count} meetup${count === 1 ? "" : "s"}`}
                  aria-expanded={isOpen}
                  className="group pointer-events-auto absolute -translate-x-1/2 -translate-y-full outline-none"
                  // Opens on a click or tap only. Opening on hover meant that
                  // scrolling across a state swept the pointer over pins and
                  // kept swapping the meetup on show.
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isOpen) onOpen(null);
                    else select(g);
                  }}
                >
                  <Pin size={size} count={count} active={isOpen} lifted={lifted} pulse={isNewest && !focus} />
                </button>
              </div>
          );
        })}

      {/* Town names in the state view, in a layer of their own above every
          pin: inside each marker, the next marker in the DOM would paint
          over them. Beside the pin's head rather than under its tip, where
          they would land on the next town; ink on a cream halo stays
          legible where two do cross, which a solid pill does not. */}
      {focus && !moving && (
        <div className="kz-fade-in absolute inset-0 z-[35]">
          {clusters.map((g) => {
            const [x, y] = toScreen(view, g.x, g.y);
            const size = g.pins.length >= 5 ? 34 : g.pins.length >= 2 ? 29 : 24;
            return (
              <span key={g.id} className="absolute" style={{ ...pct(x, y), marginTop: -rise }}>
                <span
                  className="absolute whitespace-nowrap text-[0.7rem] font-bold leading-none text-[#1c130c] [text-shadow:0_0_3px_#f5e9cf,0_0_3px_#f5e9cf,0_0_2px_#f5e9cf,0_0_1px_#f5e9cf]"
                  style={{
                    // Near the right edge the label goes on the left, or the map clips it.
                    ...(x / W > 0.8 ? { right: size / 2 + 4 } : { left: size / 2 + 4 }),
                    top: -(size * (32 / 24)) * 0.62,
                  }}
                >
                  {clusterTitle(g, false)}
                </span>
              </span>
            );
          })}
        </div>
      )}

      {/* At India scale towns are not labelled, so the chosen marker
          names itself: the page's card is beside the map, not on it. */}
      {activeCluster && !focus && !moving && (() => {
        const [x, y] = toScreen(view, activeCluster.x, activeCluster.y);
        const size = activeCluster.pins.length >= 5 ? 34 : activeCluster.pins.length >= 2 ? 29 : 24;
        return (
          <span key={activeCluster.id} className="kz-fade-in absolute z-[35]" style={pct(x, y)}>
            <span
              className="absolute whitespace-nowrap bg-[#1c130c] px-2 py-1 text-[0.72rem] font-bold leading-none text-[#f6b51e]"
              style={{
                ...(x / W > 0.7 ? { right: size / 2 + 6 } : { left: size / 2 + 6 }),
                top: -(size * (32 / 24)) * 0.78,
              }}
            >
              {clusterTitle(activeCluster, true)}
            </span>
          </span>
        );
      })()}
    </div>
  );
}

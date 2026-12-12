"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { animate, AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { geoContains, geoMercator, geoPath, type GeoProjection } from "d3-geo";
import { feature, merge } from "topojson-client";
import type { Feature, FeatureCollection, Geometry, MultiPolygon } from "geojson";
import type {
  GeometryCollection,
  MultiPolygon as TopoMultiPolygon,
  Polygon as TopoPolygon,
  Topology,
} from "topojson-specification";
import { ArrowLeft, Loader2 } from "lucide-react";
import { newestFirst, placeKey, stateKey, type MeetupPin } from "@/lib/meetups/meetups";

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

const W = 1000;
/** India in Mercator is ~1.13 times taller than wide; this leaves a thin margin of sea. */
const H = 1120;
/** Kept small so India fills the frame: the slab's wall and shadow need only a little. */
const PAD = 12;

/** A state never zooms past this, so Delhi fills the frame without becoming a blur. */
const MAX_ZOOM = 14;
/** Two pins closer than this, on screen, share one marker. */
const CLUSTER_PX = 36;

const EASE = [0.65, 0, 0.35, 1] as const;

const INK = "#1c130c";
const CREAM = "#f5e9cf";

/** Land with no meetup yet: plain paper. */
const NO_MEETUPS = "#f3e8cc";
/** Hovered land: marigold stands clear of every green. */
const HOT = "#f6b51e";
/** The rest of India while one state is in focus. */
const PALE = "#e7dfc8";
/** The state in focus, under its districts. */
const FOCUS_LAND = "#fbf4e2";
const FEATHER_MASK =
  "linear-gradient(to right, transparent, #000 9%, #000 91%, transparent), linear-gradient(to bottom, transparent, #000 8%, #000 92%, transparent)";
const FEATHER: React.CSSProperties = {
  maskImage: FEATHER_MASK,
  WebkitMaskImage: FEATHER_MASK,
  maskComposite: "intersect",
  WebkitMaskComposite: "source-in",
};

/**
 * India as a slab of earth on the sea: the green land on top, a wall of soil
 * under it. The wall is the outline repeated a step lower each time, its
 * colour going from lit soil at the top to shadow at the foot, in steps fine
 * enough (1.5 px) to read as one smooth face. Offsets are screen pixels, so
 * the slab keeps its thickness at any zoom.
 */
const WALL_STEPS = [1.5, 3, 4.5, 6, 7.5, 9, 10.5, 12];
const WALL_TOP: [number, number, number] = [0xa8, 0x6a, 0x2c];
const WALL_FOOT: [number, number, number] = [0x4a, 0x2a, 0x10];
const wallShade = (i: number, n: number) => {
  const f = n > 1 ? i / (n - 1) : 0;
  const c = WALL_TOP.map((v, k) => Math.round(v + (WALL_FOOT[k] - v) * f));
  return `rgb(${c[0]} ${c[1]} ${c[2]})`;
};
/** A soft shadow on the water, built from a few faint offset copies rather
 *  than a blur, so a zoom costs no filter work on any frame. */
const SEA_SHADOW = [
  { dx: 6, dy: 16, o: 0.1 },
  { dx: 10, dy: 22, o: 0.08 },
  { dx: 14, dy: 28, o: 0.06 },
];
/**
 * The island territories sit where they really are (Mercator, from the
 * boundary file: Andaman & Nicobar at 92–94°E, 7–14°N; Lakshadweep off
 * Kerala), but are far too thin for the mainland's 12 px wall, which smeared
 * them into brown streaks. They get a shallow wall of their own, a rim that
 * keeps the smallest atolls visible, and their name beside them.
 */
const ISLANDS: Record<string, string> = {
  andamannicobar: "Andaman & Nicobar Islands",
  lakshadweep: "Lakshadweep",
};
const ISLAND_WALL = [1.5, 3];
const isIsland = (name: string) => stateKey(name) in ISLANDS;

/** How far a chosen state rises out of the slab, and its own wall. */
const LIFT = 10;
const LIFT_WALL = [1.5, 3, 4.5, 6, 7.5, 9, 10];
/** Where a lifted state came out of the slab. */
const CAVITY = "#5e3510";

/**
 * Meetups shade the land from young sage to deep forest green: Kaziranga's
 * own grassland, and the colour the red pins stand out on best. The scale is
 * logarithmic, so the difference between one meetup and three reads as
 * clearly as between ten and thirty; past LAND_CAP it stays darkest.
 */
export const LAND_CAP = 30;
const RAMP: [number, number, number][] = [
  [0xdc, 0xeb, 0xc3],
  [0x9c, 0xc8, 0x86],
  [0x4c, 0x9a, 0x67],
  [0x0f, 0x5e, 0x48],
];

export function landFill(count: number): string {
  if (count <= 0) return NO_MEETUPS;
  const t = Math.min(1, Math.log1p(count - 1) / Math.log1p(LAND_CAP - 1)) * (RAMP.length - 1);
  const i = Math.min(Math.floor(t), RAMP.length - 2);
  const f = t - i;
  const [a, b] = [RAMP[i], RAMP[i + 1]];
  const c = a.map((v, k) => Math.round(v + (b[k] - v) * f));
  return `rgb(${c[0]} ${c[1]} ${c[2]})`;
}

/** The legend's bar: the same ramp, end to end. */
export const LAND_GRADIENT = `linear-gradient(to right, ${[1, 2, 4, 8, 15, LAND_CAP].map((n) => landFill(n)).join(", ")})`;

type StateShape = {
  key: string;
  name: string;
  d: string;
  bounds: [[number, number], [number, number]];
};

type DistrictShape = {
  id: string;
  name: string;
  d: string;
  feature: Feature<Geometry, { name: string; state: string }>;
};

type City = {
  id: string;
  name: string;
  stateKey: string;
  stateName: string;
  x: number;
  y: number;
  pins: MeetupPin[];
};

type Cluster = {
  id: string;
  x: number;
  y: number;
  cities: City[];
  pins: MeetupPin[];
};

/** Where the camera is: a point in projected space, and how far in. */
type View = { cx: number; cy: number; k: number };

const HOME: View = { cx: W / 2, cy: H / 2, k: 1 };

function toScreen(v: View, x: number, y: number): [number, number] {
  return [W / 2 + v.k * (x - v.cx), H / 2 + v.k * (y - v.cy)];
}

function viewFor(bounds: [[number, number], [number, number]]): View {
  const [[x0, y0], [x1, y1]] = bounds;
  const k = Math.min(MAX_ZOOM, 0.84 * Math.min(W / Math.max(x1 - x0, 1), H / Math.max(y1 - y0, 1)));
  return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, k: Math.max(1, k) };
}

/**
 * Greedy, biggest city first: each city joins the first marker within reach
 * or starts its own. The biggest city anchors the marker, so "Agra +2" sits
 * on Agra rather than on an average of three towns that is none of them.
 */
function cluster(cities: City[], radius: number): Cluster[] {
  const sorted = [...cities].sort((a, b) => b.pins.length - a.pins.length || a.name.localeCompare(b.name));
  const out: Cluster[] = [];
  for (const c of sorted) {
    const hit = out.find((g) => Math.hypot(g.x - c.x, g.y - c.y) <= radius);
    if (hit) {
      hit.cities.push(c);
      hit.pins.push(...c.pins);
    } else {
      out.push({ id: c.id, x: c.x, y: c.y, cities: [c], pins: [...c.pins] });
    }
  }
  for (const g of out) {
    g.pins.sort(newestFirst);
    g.id = g.cities.map((c) => c.id).join("+");
  }
  return out;
}

/**
 * "Agra", "Agra +1" — or, once a marker swallows several towns of one state
 * (all of Uttar Pradesh is one marker on a phone), the state: "Agra +13"
 * would credit Agra with Kanpur's meetups. Only at India scale: zoomed into
 * the state, naming the marker after the state says nothing.
 */
function clusterTitle(g: Cluster, wholeIndia: boolean): string {
  const [first, ...rest] = g.cities;
  if (wholeIndia && rest.length >= 2 && rest.every((c) => c.stateKey === first.stateKey)) return first.stateName;
  return rest.length ? `${first.name} +${rest.length}` : first.name;
}

/** Fetches a TopoJSON file once per page load, however many maps ask. */
const topoCache = new Map<string, Promise<Topology>>();
function loadTopo(url: string): Promise<Topology> {
  let p = topoCache.get(url);
  if (!p) {
    p = fetch(url).then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json() as Promise<Topology>;
    });
    p.catch(() => topoCache.delete(url));
    topoCache.set(url, p);
  }
  return p;
}

export type Spotlight = { key: string; nonce: number } | null;

/** A marker the visitor chose: its meetups (newest first), and which one to show. */
export type MapSelection = {
  /** "Agra", "Agra +2", or the state at India scale. */
  title: string;
  /** Every town the marker stands for, when it is more than one. */
  places: string[];
  pins: MeetupPin[];
  index: number;
};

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
  const [stageW, setStageW] = useState(0);

  const [statesTopo, setStatesTopo] = useState<Topology | null>(null);
  const [districtsTopo, setDistrictsTopo] = useState<Topology | null>(null);
  const [failed, setFailed] = useState(false);

  const [view, setView] = useState<View>(HOME);
  const [moving, setMoving] = useState(false);
  const viewRef = useRef(view);
  viewRef.current = view;

  const [hoverState, setHoverState] = useState<string | null>(null);
  const [hoverDistrict, setHoverDistrict] = useState<string | null>(null);

  const pendingOpen = useRef<string | null>(null);
  // Read inside effects that must not re-run when the page re-renders.
  const onOpenRef = useRef(onOpen);
  onOpenRef.current = onOpen;

  // ─── Data ──────────────────────────────────────────────────────────

  useEffect(() => {
    let alive = true;
    loadTopo("/geo/india-states.json")
      .then((t) => alive && setStatesTopo(t))
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
    };
  }, []);

  // Districts are only ever seen one state at a time, so they wait for the
  // first zoom rather than weighing down the India view.
  useEffect(() => {
    if (!focus || districtsTopo) return;
    let alive = true;
    loadTopo("/geo/india-districts.json")
      .then((t) => alive && setDistrictsTopo(t))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [focus, districtsTopo]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    // Measured once now as well: ResizeObserver reports during a rendering
    // frame, and a tab opened in the background gets none — the pins would
    // wait for a width that never came.
    setStageW(el.getBoundingClientRect().width);
    const ro = new ResizeObserver(([entry]) => setStageW(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // ─── Geometry, projected once ──────────────────────────────────────

  const geo = useMemo(() => {
    if (!statesTopo) return null;
    const obj = statesTopo.objects.states as GeometryCollection<{ name: string }>;
    const fc = feature(statesTopo, obj) as FeatureCollection<Geometry, { name: string }>;
    const projection: GeoProjection = geoMercator().fitExtent(
      [
        [PAD, PAD],
        [W - PAD, H - PAD],
      ],
      fc,
    );
    const path = geoPath(projection);
    const states: StateShape[] = fc.features.map((f) => ({
      key: stateKey(f.properties.name),
      name: f.properties.name,
      d: path(f) ?? "",
      bounds: path.bounds(f),
    }));
    // Every state is a polygon or multipolygon; the file has nothing else.
    const polys = obj.geometries.filter(
      (g): g is TopoPolygon<{ name: string }> | TopoMultiPolygon<{ name: string }> =>
        g.type === "Polygon" || g.type === "MultiPolygon",
    );
    // Mainland and islands are drawn as separate slabs (see ISLANDS).
    const mainland = polys.filter((g) => !isIsland(g.properties?.name ?? ""));
    const islandPolys = polys.filter((g) => isIsland(g.properties?.name ?? ""));
    const outline = path(merge(statesTopo, mainland) as MultiPolygon) ?? "";
    const islandOutline = islandPolys.length ? path(merge(statesTopo, islandPolys) as MultiPolygon) ?? "" : "";
    const islands = states
      .filter((s) => s.key in ISLANDS)
      .map((s) => ({ key: s.key, label: ISLANDS[s.key], bounds: s.bounds }));
    return { projection, path, states, outline, islandOutline, islands };
  }, [statesTopo]);

  const districtsByState = useMemo(() => {
    if (!districtsTopo || !geo) return null;
    const fc = feature(
      districtsTopo,
      districtsTopo.objects.districts as GeometryCollection<{ name: string; state: string }>,
    ) as FeatureCollection<Geometry, { name: string; state: string }>;
    const out = new Map<string, DistrictShape[]>();
    fc.features.forEach((f, i) => {
      const k = stateKey(f.properties.state || "");
      const list = out.get(k) ?? [];
      list.push({ id: `${k}-${i}`, name: f.properties.name, d: geo.path(f) ?? "", feature: f });
      out.set(k, list);
    });
    return out;
  }, [districtsTopo, geo]);

  const countByState = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of pins) m.set(stateKey(p.state), (m.get(stateKey(p.state)) ?? 0) + 1);
    return m;
  }, [pins]);

  const cities = useMemo<City[]>(() => {
    if (!geo) return [];
    const groups = new Map<string, MeetupPin[]>();
    for (const p of pins) {
      const id = `${stateKey(p.state)}|${placeKey(p.city || p.district || p.venue)}`;
      const list = groups.get(id) ?? [];
      list.push(p);
      groups.set(id, list);
    }
    return [...groups.entries()].flatMap(([id, list]) => {
      const lon = list.reduce((s, p) => s + p.lon, 0) / list.length;
      const lat = list.reduce((s, p) => s + p.lat, 0) / list.length;
      const xy = geo.projection([lon, lat]);
      if (!xy) return [];
      const first = list[0];
      return [
        {
          id,
          name: first.city || first.district || first.venue,
          stateKey: stateKey(first.state),
          stateName: first.state,
          x: xy[0],
          y: xy[1],
          pins: list,
        },
      ];
    });
  }, [pins, geo]);

  const focusShape = useMemo(() => geo?.states.find((s) => s.key === focus) ?? null, [geo, focus]);
  const target = useMemo<View>(() => (focusShape ? viewFor(focusShape.bounds) : HOME), [focusShape]);

  /** Markers for where the camera is going, not where it is mid-flight —
   *  otherwise they would merge and split a dozen times per zoom. */
  const clusters = useMemo(() => {
    if (!stageW) return [];
    const unitsPerPx = W / stageW;
    const visible = focus ? cities.filter((c) => c.stateKey === focus) : cities;
    return cluster(visible, (CLUSTER_PX * unitsPerPx) / target.k);
  }, [cities, focus, stageW, target.k]);

  const newestKey = useMemo(() => [...pins].sort(newestFirst)[0]?.key, [pins]);

  const focusDistricts = useMemo(() => {
    if (!focus || !districtsByState) return [];
    const inState = pins.filter((p) => stateKey(p.state) === focus);
    return (districtsByState.get(focus) ?? []).map((d) => ({
      ...d,
      meetups: inState.filter((p) => geoContains(d.feature, [p.lon, p.lat])).length,
    }));
  }, [focus, districtsByState, pins]);

  // ─── Camera ────────────────────────────────────────────────────────

  useEffect(() => {
    const from = viewRef.current;
    const to = target;
    if (from.cx === to.cx && from.cy === to.cy && from.k === to.k) return;
    setMoving(true);
    // Centre glides, scale moves geometrically: 1→14 then feels like the
    // same speed all the way in, instead of rushing the last few steps.
    const controls = animate(0, 1, {
      duration: reduce ? 0 : 0.95,
      ease: EASE,
      onUpdate: (t) =>
        setView({
          cx: from.cx + (to.cx - from.cx) * t,
          cy: from.cy + (to.cy - from.cy) * t,
          k: from.k * Math.pow(to.k / from.k, t),
        }),
      onComplete: () => {
        setView(to);
        setMoving(false);
      },
    });
    return () => controls.stop();
  }, [target, reduce]);

  // A card belongs to the view it was opened in.
  useEffect(() => {
    onOpenRef.current(null);
    setHoverDistrict(null);
  }, [focus]);

  // ─── Choosing a marker ─────────────────────────────────────────────

  const select = (g: Cluster, index = 0) =>
    onOpen({ title: clusterTitle(g, !focus), places: g.cities.map((c) => c.name), pins: g.pins, index });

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

  const transform = `translate(${W / 2 - view.k * view.cx} ${H / 2 - view.k * view.cy}) scale(${view.k})`;
  /** Screen pixels as map units at the current zoom. */
  const px = (n: number) => (n * (stageW ? W / stageW : 1)) / view.k;
  /** The state is out of the slab: zoomed in and the camera at rest. */
  const raised = !!focus && !!focusShape && !moving;
  /** Pins, labels and the card ride up with the lifted state. */
  const rise = focus ? LIFT : 0;
  /** The marker standing for the meetup on show, if any. */
  const activeCluster = activeKey ? clusters.find((c) => c.pins.some((p) => p.key === activeKey)) ?? null : null;
  const pct = (x: number, y: number) => ({ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` });

  const chip = (() => {
    // The page's caption already names the state in view, so zoomed in the
    // chip only speaks up for the district under the mouse.
    if (focus && focusShape) {
      return hoverDistrict ? { title: hoverDistrict, sub: `District in ${focusShape.name}` } : null;
    }
    if (hoverState) {
      const s = geo?.states.find((x) => x.key === hoverState);
      const n = countByState.get(hoverState) ?? 0;
      return { title: s?.name ?? "", sub: n ? `${n} meetup${n === 1 ? "" : "s"} · click to zoom in` : "No meetups yet · click to look" };
    }
    return null;
  })();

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
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="absolute inset-0 h-full w-full"
          // Zoomed in, the neighbouring states run off the edge of the map;
          // feathered, they sink into the sea instead of stopping at a hard
          // rectangle. At India scale the country fits, so nothing is masked.
          style={view.k > 1.25 ? FEATHER : undefined}
          aria-hidden="true"
          onClick={() => {
            // Open sea: put the card away, then step back out to India.
            if (activeKey) onOpen(null);
            else if (focus) onFocus(null);
          }}
        >
          <defs>
            {focusShape && (
              <clipPath id="kz-focus-clip">
                <path d={focusShape.d} />
              </clipPath>
            )}
            {/* A soft shadow under the state in focus. It is drawn only once
                the camera has settled, so no frame of a zoom pays for a blur. */}
            <filter id="kz-focus-shadow" x="-20%" y="-20%" width="140%" height="150%">
              <feGaussianBlur stdDeviation={px(10)} />
            </filter>
          </defs>

          <g transform={transform}>
            {SEA_SHADOW.map((sh) => (
              <path key={sh.dy} d={geo.outline} fill="#0a1450" opacity={sh.o} transform={`translate(${px(sh.dx)} ${px(sh.dy)})`} />
            ))}
            {WALL_STEPS.map((o, i) => (
              <path key={o} d={geo.outline} fill={wallShade(i, WALL_STEPS.length)} transform={`translate(0 ${px(o)})`} />
            ))}
            {ISLAND_WALL.map((o, i) => (
              <path key={`i${o}`} d={geo.islandOutline} fill={wallShade(i + 2, WALL_STEPS.length)} stroke={wallShade(i + 2, WALL_STEPS.length)} strokeWidth={1.6} vectorEffect="non-scaling-stroke" transform={`translate(0 ${px(o)})`} />
            ))}

            {geo.states.map((s) => {
              const n = countByState.get(s.key) ?? 0;
              const isFocus = s.key === focus;
              const hot = !focus && hoverState === s.key;
              // Zoomed in, the rest of India goes pale so the state reads;
              // once the state has lifted out, its place in the slab is a hole.
              const fill = isFocus ? (raised ? CAVITY : FOCUS_LAND) : focus ? PALE : hot ? HOT : landFill(n);
              return (
                <path
                  key={s.key}
                  d={s.d}
                  fill={fill}
                  // An island's rim is its own colour, so an atoll a fraction
                  // of a pixel across still shows as a dot of land.
                  stroke={s.key in ISLANDS ? fill : "#fffaf0"}
                  strokeWidth={s.key in ISLANDS ? 2.4 : 0.9}
                  vectorEffect="non-scaling-stroke"
                  strokeLinejoin="round"
                  className="cursor-pointer transition-[fill] duration-300 ease-out"
                  // Mouse only: a tap is a click, and a "hover" left behind by
                  // a finger would pin the chip to whatever was touched last.
                  onPointerEnter={(e) => e.pointerType === "mouse" && setHoverState(s.key)}
                  onPointerLeave={() => setHoverState((h) => (h === s.key ? null : h))}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!isFocus) onFocus(s.key);
                  }}
                />
              );
            })}

            <path
              d={geo.outline}
              fill="none"
              stroke={INK}
              strokeOpacity={0.55}
              strokeWidth={1.2}
              vectorEffect="non-scaling-stroke"
              strokeLinejoin="round"
              pointerEvents="none"
            />

            {/* The island groups, named at India scale. The name sits just
                off the islands, in the open sea toward the mainland, with a
                halo of the sea's own blue so the dotted water never runs
                through the letters. */}
            {!focus &&
              geo.islands.map((g) => {
                const [[x0, y0], [, y1]] = g.bounds;
                return (
                  <text
                    key={g.key}
                    x={x0 - px(10)}
                    y={(y0 + y1) / 2}
                    textAnchor="end"
                    dominantBaseline="middle"
                    fontSize={px(13)}
                    fontWeight={700}
                    fill="#f5e9cf"
                    stroke="#2343b8"
                    strokeWidth={px(4)}
                    strokeLinejoin="round"
                    paintOrder="stroke"
                    pointerEvents="none"
                    className="kz-fade-in"
                  >
                    {g.label}
                  </text>
                );
              })}

            {/* The chosen state, lifted out of the slab once the camera
                settles: a soft shadow and its own wall of soil under it, its
                districts on top, shaded by their own meetups. The lift is a
                CSS animation from 0 to the resting offset. */}
            {raised && focusShape && (
              <g className="kz-lift" style={{ transform: `translateY(${-px(LIFT)}px)` }}>
                <path d={focusShape.d} fill="#0a1450" opacity={0.4} filter="url(#kz-focus-shadow)" transform={`translate(${px(6)} ${px(LIFT + 14)})`} />
                {LIFT_WALL.map((o, i) => (
                  <path key={o} d={focusShape.d} fill={wallShade(i, LIFT_WALL.length)} transform={`translate(0 ${px(o)})`} />
                ))}
                <path d={focusShape.d} fill={FOCUS_LAND} />
                <g clipPath="url(#kz-focus-clip)">
                {focusDistricts.map((d) => (
                  <path
                    key={d.id}
                    d={d.d}
                    fill={hoverDistrict === d.name ? HOT : d.meetups ? landFill(d.meetups) : "transparent"}
                    stroke={INK}
                    strokeOpacity={0.22}
                    strokeWidth={0.8}
                    vectorEffect="non-scaling-stroke"
                    className="transition-[fill] duration-200"
                    onPointerEnter={(e) => e.pointerType === "mouse" && setHoverDistrict(d.name)}
                    onPointerLeave={() => setHoverDistrict((h) => (h === d.name ? null : h))}
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpen(null);
                    }}
                  />
                ))}
                </g>
                <path d={focusShape.d} fill="none" stroke={INK} strokeOpacity={0.8} strokeWidth={1.6} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
              </g>
            )}
          </g>
        </svg>
      )}

      {/* ─── Markers, labels and the card: HTML over the SVG ─── */}
      <div className="pointer-events-none absolute inset-0">
        {/* The drop-in is a CSS animation, not framer-motion, for the reason
            app/template.tsx gives: a JS `initial={{ opacity: 0 }}` leaves the
            pins invisible whenever animation frames do not arrive (a tab
            opened in the background). A CSS one only plays them in. Keyed by
            view, so zooming drops in the new set. */}
        {geo &&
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
                    ["--delay" as string]: `${0.35 + i * 0.012}s`,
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

      {/* ─── Chrome ─── */}
      <div className="pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-3 sm:inset-x-5 sm:top-5">
        <div className="flex min-w-0 items-center gap-2">
          <AnimatePresence initial={false}>
            {focus && (
              <motion.button
                key="back"
                type="button"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                onClick={() => onFocus(null)}
                className="kz-focus pointer-events-auto inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-[#1c130c] px-4 text-[0.82rem] font-semibold text-[#f6b51e] transition-colors hover:bg-[#c8102e] hover:text-[#f5e9cf]"
              >
                <ArrowLeft size={15} /> India
              </motion.button>
            )}
          </AnimatePresence>
          {chip && (
            <div className="min-w-0 rounded-lg bg-[#fffaf0] px-3.5 py-2 shadow-[0_8px_20px_-10px_rgba(10,20,80,0.6)]">
              <p className="truncate text-[0.85rem] font-bold leading-tight">{chip.title}</p>
              <p className="truncate text-[0.7rem] font-semibold text-[#5e4a35]">{chip.sub}</p>
            </div>
          )}
        </div>
      </div>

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

/** The red map pin. A count replaces the dot when it stands for several meetups. */
function Pin({
  size,
  count,
  active,
  lifted,
  pulse,
}: {
  size: number;
  count: number;
  active: boolean;
  lifted: boolean;
  pulse: boolean;
}) {
  const h = size * (32 / 24);
  return (
    <span className="relative block" style={{ width: size, height: h }}>
      {/* The newest meetup in the house pulses three times as the map
          arrives, so it has a "now" — then rests: nothing moves for ever. */}
      {pulse && (
        <span className="absolute bottom-0 left-1/2 h-3 w-3 -translate-x-1/2 translate-y-1/2 rounded-full bg-[#c8102e] opacity-60 motion-safe:animate-[ping_1.2s_cubic-bezier(0,0,0.2,1)_3_forwards]" />
      )}
      <span
        className={`absolute bottom-0 left-1/2 h-1.5 -translate-x-1/2 translate-y-1/2 rounded-full bg-[#1c130c]/30 blur-[1px] transition-all duration-300 ${
          lifted ? "w-4 opacity-60" : "w-3 opacity-100"
        }`}
      />
      <svg
        viewBox="0 0 24 32"
        width={size}
        height={h}
        className={`relative block origin-bottom drop-shadow-[0_2px_2px_rgba(28,19,12,0.25)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1 group-hover:scale-110 group-focus-visible:-translate-y-1 group-focus-visible:scale-110 ${
          lifted ? "-translate-y-1 scale-110" : ""
        }`}
      >
        <path
          d="M12 31.2s10.4-10 10.4-18.6a10.4 10.4 0 1 0-20.8 0C1.6 21.2 12 31.2 12 31.2z"
          fill={active ? INK : "#c8102e"}
          stroke="#fff"
          strokeWidth={1.8}
          className="transition-[fill] duration-200"
        />
        {count > 1 ? (
          <text x="12" y="16.6" textAnchor="middle" fontSize={count > 9 ? 9.5 : 11} fontWeight={800} fill="#fff" fontFamily="Montserrat, sans-serif">
            {count}
          </text>
        ) : (
          <circle cx="12" cy="12.6" r="3.8" fill={CREAM} />
        )}
      </svg>
      <span className="pointer-events-none absolute inset-0 rounded-full ring-[#1c130c] group-focus-visible:ring-2" />
    </span>
  );
}

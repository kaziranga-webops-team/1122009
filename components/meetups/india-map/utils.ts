import type { Topology } from "topojson-specification";
import { loadFeed } from "@/lib/core/feeds";
import { newestFirst, stateKey } from "@/lib/meetups/meetups";
import {
  H,
  ISLANDS,
  LAND_CAP,
  MAX_ZOOM,
  NO_MEETUPS,
  RAMP,
  W,
  WALL_FOOT,
  WALL_TOP,
} from "@/components/meetups/india-map/constants";
import type { Cluster, City, View } from "@/components/meetups/india-map/types";

export const wallShade = (i: number, n: number) => {
  const f = n > 1 ? i / (n - 1) : 0;
  const c = WALL_TOP.map((v, k) => Math.round(v + (WALL_FOOT[k] - v) * f));
  return `rgb(${c[0]} ${c[1]} ${c[2]})`;
};

export const isIsland = (name: string) => stateKey(name) in ISLANDS;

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

type Bounds = [[number, number], [number, number]];

export function toScreen(v: View, x: number, y: number): [number, number] {
  return [W / 2 + v.k * (x - v.cx), H / 2 + v.k * (y - v.cy)];
}

const views = new WeakMap<Bounds, View>();
/** The view that frames a state: the same object every time, so what is drawn for it is drawn once. */
export function viewFor(bounds: Bounds): View {
  const known = views.get(bounds);
  if (known) return known;
  const [[x0, y0], [x1, y1]] = bounds;
  const k = Math.min(MAX_ZOOM, 0.84 * Math.min(W / Math.max(x1 - x0, 1), H / Math.max(y1 - y0, 1)));
  const view = { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, k: Math.max(1, k) };
  views.set(bounds, view);
  return view;
}

/** A point in map units as CSS percentages of the stage. */
export const pct = (x: number, y: number) => ({ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%` });

/**
 * Greedy, biggest city first: each city joins the first marker within reach
 * or starts its own. The biggest city anchors the marker, so "Agra +2" sits
 * on Agra rather than on an average of three towns that is none of them.
 */
export function cluster(cities: City[], radius: number): Cluster[] {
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
export function clusterTitle(g: Cluster, wholeIndia: boolean): string {
  const [first, ...rest] = g.cities;
  if (wholeIndia && rest.length >= 2 && rest.every((c) => c.stateKey === first.stateKey)) return first.stateName;
  return rest.length ? `${first.name} +${rest.length}` : first.name;
}

/** Fetches a TopoJSON file once per page load, however many maps ask. */
export function loadTopo(url: string): Promise<Topology> {
  return loadFeed<Topology>(url).then((t) => {
    if (!t) throw new Error(`${url} did not load`);
    return t;
  });
}

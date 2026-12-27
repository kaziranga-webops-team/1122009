import type { Person } from "@/components/council/council-page/types";
import { podiumOf } from "@/components/council/council-page/utils";

/** The most posters in the scene; more would strain a phone. */
const MAX = 18;

/** Where a poster floats before the ring forms, as seen on the screen when the scene opens. */
export interface Drift {
  x: number;
  y: number;
  /** Towards you; the nearest are cut off by the edges of the screen, the furthest are small and pale. */
  z: number;
  /** Turned a little away, and leaning. */
  yaw: number;
  roll: number;
  /** 1 is clear; less lets the background through, like haze over distance. */
  clear: number;
}

export interface RingCard {
  p: Person;
  leader: boolean;
  /** The width it is drawn at: leaders at the size they land, so they arrive sharp. */
  base: number;
  /** Its width in the ring, against `base`. */
  scale: number;
  /** Degrees round its ring; 0 faces you when the ring stops. */
  angle: number;
  drift: Drift;
}

export interface Tier {
  y: number;
  radius: number;
  /** Which way it turns. */
  dir: 1 | -1;
  cards: RingCard[];
}

export interface Scene {
  tiers: Tier[];
  /** The camera's angle once the ring has formed. */
  tilt: number;
  /** The title's size inside the ring, against its size on the page: always narrower than the ring. */
  title: number;
}

/**
 * Who is in the scene and in what order: the Secretary first (the ring stops
 * with them in front), the Web Admin and Deputy Secretary at either side. The
 * community heads stay out: theirs are plain photos, not council posters.
 */
export function cast(people: Person[]): Person[] {
  const shown = people.filter((p) => p.image && p.tier !== "heads");
  const { secretary, deputy, web, rest } = podiumOf(shown.filter((p) => p.tier === "leadership"));
  const others = shown.filter((p) => p.tier !== "leadership");
  const front = [secretary, web, ...rest].filter((p) => !!p);
  const room = MAX - front.length - (deputy ? 1 : 0);
  const picked = others.length <= room ? others : Array.from({ length: room }, (_, i) => others[Math.floor((i * others.length) / room)]);
  return [...front, ...picked, ...(deputy ? [deputy] : [])];
}

/** Evenly scattered numbers from 0 to 1, the same every time. */
const spread = (i: number, step: number) => (0.5 + i * step) % 1;

/** The nth poster's place in the air: every fifth is close by at an edge, the rest fall away into the distance. */
function driftOf(n: number, vw: number, vh: number, eye: number): Drift {
  const near = n % 5 === 0;
  const k = near ? n / 5 : n;
  const z = near ? eye * (0.24 + 0.14 * spread(k, 0.618)) : -eye * (0.02 + 0.95 * spread(k, 0.618));
  // Further back the view is wider, so the same spot on the screen lies further out.
  const wide = (eye - z) / eye;
  const x = near ? [-0.46, 0.45, 0.2, -0.22][k % 4] : (spread(k, 0.755) - 0.5) * 0.96;
  const y = near ? [0.36, -0.3, 0.48, -0.47][k % 4] : (spread(k, 0.57) - 0.5) * 0.86;
  return { x: x * vw * wide, y: y * vh * wide, z, yaw: (spread(k, 0.41) - 0.5) * 70, roll: (spread(k, 0.29) - 0.5) * 34, clear: near ? 1 : Math.max(0.3, 1 + z / (eye * 1.15)) };
}

/** Its size on the page now, for a poster or the title. */
export type Measure = (what: Person | "title") => number;

/** One wide ring on a laptop; on a tall screen two, above and below the title, turning opposite ways. */
export function layRing(people: Person[], vw: number, vh: number, measure: Measure): Scene {
  const one = vw >= 1000 || vw > vh;
  const eye = vw >= 1024 ? 1500 : 1100;
  const width = Math.round(one ? Math.min(160, vw * 0.112, vh * 0.22) : Math.min(150, vw * 0.27, vh * 0.17));
  const lay = (list: Person[], y: number, dir: 1 | -1): Tier => ({
    y,
    dir,
    radius: Math.min(vw * (one ? 0.37 : 0.43), Math.max(width * 1.5, (list.length * width * 1.12) / (2 * Math.PI))),
    cards: list.map((p, i) => {
      const leader = p.tier === "leadership";
      const base = Math.round((leader && measure(p)) || width);
      return { p, leader, base, scale: width / base, angle: (i * 360) / list.length, drift: driftOf(people.indexOf(p) + 1, vw, vh, eye) };
    }),
  });
  // The upper ring is the upper council and the heads, the lower one the regional coordinators.
  // `cast` puts the Secretary first and the Deputy last, so in a ring they stay neighbours.
  let upper = people.filter((p) => p.tier !== "rc");
  let lower = people.filter((p) => p.tier === "rc");
  // A year with only one of the two is shared out evenly, the leaders still on top.
  if (!upper.length || !lower.length) {
    const half = Math.ceil(people.length / 2);
    upper = [...people.slice(0, half - 1), people[people.length - 1]];
    lower = people.slice(half - 1, -1);
  }
  const tiers = one || !lower.length ? [lay(people, 0, 1)] : [lay(upper, -vh * 0.23, -1), lay(lower, vh * 0.24, 1)];
  const inside = Math.min(...tiers.map((t) => t.radius)) * 1.5;
  return { tiers, tilt: one ? -14 : 0, title: Math.min(0.86, inside / (measure("title") || inside)) };
}

/* Each of these always lists the same steps, so the browser blends one into the next smoothly. */

/** A poster: its place, or (with `radius`) its place round a ring. */
export const cardAt = (c: { x?: number; y?: number; z?: number; angle: number; radius?: number; roll?: number; scale: number }) =>
  `translate3d(${(c.x ?? 0).toFixed(1)}px, ${(c.y ?? 0).toFixed(1)}px, ${(c.z ?? 0).toFixed(1)}px) rotateY(${c.angle.toFixed(2)}deg) translateZ(${(c.radius ?? 0).toFixed(1)}px) rotateZ(${(c.roll ?? 0).toFixed(1)}deg) scale(${c.scale.toFixed(4)})`;

export const tierAt = (y: number, turn: number) => `translate3d(0px, ${y.toFixed(1)}px, 0px) rotateY(${turn.toFixed(2)}deg)`;

/** The camera; `away` is how far off it stands. */
export const cameraAt = (angle: number, away: number) => `translate3d(0px, 0px, ${(-away).toFixed(1)}px) rotateX(${angle}deg)`;

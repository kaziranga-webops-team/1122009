import { cameraAt, cardAt, tierAt, type RingCard, type Scene, type Tier } from "@/components/council/council-page/film/ring";

/*
 * The scene, shot by shot. Every moving thing runs on one clock of `LENGTH`
 * milliseconds; the marks below are fractions of it.
 */
export const LENGTH = 6000;
const at = (ms: number) => ms / LENGTH;
/** The posters have come up out of the distance and hang in the air, drifting. */
const ARRIVED = at(1500);
const GATHER = at(1850);
/** They have swirled into the ring. */
const FORMED = at(3500);
/** The title lands inside it. */
export const HIT = 3050;
/** The ring stops with the Secretary in front... */
const STOP = at(4650);
/** ...and the upper council steps forward. */
const FORWARD = at(5300);

const SWOOP = "cubic-bezier(0.6, 0, 0.2, 1)";

/** How far round a ring starts, in degrees. */
const BEFORE = 330;
const SWAY = 14;

export const cameraShot = (s: Scene): Keyframe[] => [
  { offset: 0, transform: cameraAt(0, 2600), easing: "cubic-bezier(0.1, 0.7, 0.2, 1)" },
  { offset: ARRIVED, transform: cameraAt(0, 60), easing: "linear" },
  { offset: GATHER, transform: cameraAt(0, 0), easing: SWOOP },
  { offset: FORMED, transform: cameraAt(s.tilt, 0) },
  { offset: 1, transform: cameraAt(s.tilt, 0) },
];

export const tierShot = (t: Tier): Keyframe[] => [
  { offset: 0, transform: tierAt(0, -BEFORE * t.dir), easing: "linear" },
  { offset: GATHER, transform: tierAt(0, (SWAY - BEFORE) * t.dir), easing: "cubic-bezier(0.55, 0.02, 0.4, 0.96)" },
  { offset: FORMED, transform: tierAt(t.y, -62 * t.dir), easing: "cubic-bezier(0.15, 0.5, 0.3, 1)" },
  { offset: STOP, transform: tierAt(t.y, 0) },
  { offset: 1, transform: tierAt(t.y, 0) },
];

/** `j`: its turn to leave for the ring, of `n`. */
export function cardShot(t: Tier, c: RingCard, j: number, n: number): Keyframe[] {
  const d = c.drift;
  // The ring is already part-turned while they float, so their places are laid out against that turn.
  const turn = -(BEFORE - SWAY / 2) * t.dir;
  const rad = (-turn * Math.PI) / 180;
  const x = d.x * Math.cos(rad) + d.z * Math.sin(rad);
  const z = -d.x * Math.sin(rad) + d.z * Math.cos(rad);
  // Facing you, by whichever way round is the shorter turn to its place in the ring.
  const facing = d.yaw - turn;
  const angle = facing + 360 * Math.round((c.angle - facing) / 360);
  const afloat = (sway: number) => cardAt({ x, y: d.y + sway, z, angle, roll: d.roll, scale: c.scale });
  const ring = cardAt({ angle: c.angle, radius: t.radius, scale: c.scale });
  // The upper council comes towards you; the others drop back to give them the stage.
  const side = c.angle > 180 ? c.angle - 360 : c.angle;
  const end = c.leader ? cardAt({ y: -10, angle: c.angle + side * 0.2, radius: t.radius * 1.06, scale: c.scale * 1.12 }) : cardAt({ angle: c.angle, radius: t.radius * 0.94, scale: c.scale * 0.8 });
  return [
    { offset: 0, transform: afloat(j % 2 ? 16 : -16), easing: "ease-in-out" },
    { offset: GATHER + at(260) * (j / n) - at(200), transform: afloat(0), easing: "cubic-bezier(0.55, 0, 0.2, 1)" },
    { offset: FORMED, transform: ring },
    { offset: STOP - at(150), transform: ring, easing: "cubic-bezier(0.3, 0, 0.1, 1)" },
    { offset: FORWARD, transform: end },
    { offset: 1, transform: end },
  ];
}

/** The haze over a poster: pale in the distance, clear once it is in the ring. */
export const hazeShot = (c: RingCard): Keyframe[] => [
  { offset: 0, opacity: 0 },
  { offset: at(500), opacity: c.drift.clear * 0.8 },
  { offset: GATHER, opacity: c.drift.clear, easing: SWOOP },
  { offset: FORMED, opacity: 1 },
  { offset: 1, opacity: 1 },
];

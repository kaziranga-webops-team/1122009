import {
  FLIGHT,
  HOME,
  MAX_SLOT,
  RETURN,
  SLOT_SCALE,
  SLOT_Y,
  TILTS,
  VELOCITY_WINDOW,
} from "@/components/meetups/region-deck/constants";
import type { Body, Drag, Phase, Pose } from "@/components/meetups/region-deck/types";

export function slotPose(depth: number): Pose {
  const d = Math.min(Math.max(depth, 0), MAX_SLOT);
  return { x: 0, y: d * SLOT_Y, r: TILTS[d] ?? 0, s: 1 - d * SLOT_SCALE };
}

export const lerpPose = (a: Pose, b: Pose, t: number): Pose => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
  r: a.r + (b.r - a.r) * t,
  s: a.s + (b.s - a.s) * t,
});

export const poseTransform = ({ x, y, r, s }: Pose) =>
  `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${r.toFixed(3)}deg) scale(${s.toFixed(4)})`;

export function makeBody(depth: number): Body {
  const pose = slotPose(depth);
  return { ...pose, vx: 0, vy: 0, vr: 0, vs: 0, phase: "rest", out: pose, dx: 1, dy: 0, z: null, apexZ: null };
}

function springAxis(value: number, velocity: number, target: number, spring: { k: number; c: number }, dt: number) {
  const accel = -spring.k * (value - target) - spring.c * velocity;
  const v = velocity + accel * dt;
  return [value + v * dt, v] as const;
}

export function stepBody(body: Body, target: Pose, dt: number) {
  const spring = body.phase === "out" ? FLIGHT : body.phase === "return" ? RETURN : HOME;
  // Sub-steps keep a stiff spring stable on a slow frame.
  const steps = Math.max(1, Math.ceil(dt * 240));
  const h = dt / steps;
  for (let i = 0; i < steps; i++) {
    [body.x, body.vx] = springAxis(body.x, body.vx, target.x, spring, h);
    [body.y, body.vy] = springAxis(body.y, body.vy, target.y, spring, h);
    [body.r, body.vr] = springAxis(body.r, body.vr, target.r, spring, h);
    [body.s, body.vs] = springAxis(body.s, body.vs, target.s, spring, h);
  }
}

export const isSettled = (b: Body, t: Pose) =>
  Math.abs(b.x - t.x) < 0.1 &&
  Math.abs(b.y - t.y) < 0.1 &&
  Math.abs(b.r - t.r) < 0.02 &&
  Math.abs(b.s - t.s) < 0.0005 &&
  Math.abs(b.vx) + Math.abs(b.vy) < 2 &&
  Math.abs(b.vr) < 1 &&
  Math.abs(b.vs) < 0.01;

/** How far along (ux, uy) a w×h card must travel to clear the pile. */
export function clearance(w: number, h: number, ux: number, uy: number) {
  const along = Math.min(ux === 0 ? Infinity : w / Math.abs(ux), uy === 0 ? Infinity : h / Math.abs(uy));
  return along + 24;
}

export function releaseVelocity(samples: Drag["samples"]) {
  const last = samples[samples.length - 1];
  const first = samples.find((s) => last && last.t - s.t <= VELOCITY_WINDOW);
  if (!first || !last || last.t - first.t < 8) return { vx: 0, vy: 0 };
  const dt = last.t - first.t;
  return { vx: (last.x - first.x) / dt, vy: (last.y - first.y) / dt };
}

export const cardState = (phase: Phase) => (phase === "drag" ? "drag" : phase === "rest" ? "rest" : "fly");

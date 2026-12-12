export type Phase = "rest" | "drag" | "out" | "return";

export interface Pose {
  x: number;
  y: number;
  r: number;
  s: number;
}

/** One card as a small spring body. */
export interface Body extends Pose {
  vx: number;
  vy: number;
  vr: number;
  vs: number;
  phase: Phase;
  out: Pose;
  dx: number;
  dy: number;
  z: number | null;
  apexZ: number | null;
}

/** The top card in the hand: where the pointer started and its recent path. */
export interface Drag {
  pointerId: number;
  index: number;
  startX: number;
  startY: number;
  baseX: number;
  baseY: number;
  width: number;
  lever: number;
  moved: boolean;
  samples: { t: number; x: number; y: number }[];
}

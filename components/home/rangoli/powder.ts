/*
 * The powder itself: every grain of the rangoli and the simple physics that
 * moves it (lift, gravity, bounce, friction, the trip home). Plain data and
 * arithmetic, no DOM: the canvas loop (useRangoliPowder) feeds it the hand
 * and draws what it leaves. Where a grain leaves or comes home, the loop is
 * told through a callback so it can clear or repaint that cell of the picture.
 */

import {
  AIR,
  BOUNCE,
  BOUNCE_MIN,
  CARRY,
  CELL,
  COLS,
  FRICTION,
  GRAVITY,
  HOLD_MS,
  HOP,
  KICK,
  LIFT,
  RETURN_MS,
  SIZE,
  STAGGER_MS,
} from "./constants";

/** Called with a cell's top-left corner, in rangoli rendering px. */
export type CellPaint = (hx: number, hy: number) => void;

export type Powder = {
  cellColor: Uint32Array; // per cell; 0 = no powder
  cellGrain: Int32Array; // per cell; -1 = at home
  // one entry per grain in flight (struct of arrays), in rangoli rendering px
  PX: Float32Array;
  PY: Float32Array;
  VX: Float32Array;
  VY: Float32Array;
  HX: Float32Array;
  HY: Float32Array;
  RX: Float32Array;
  RY: Float32Array;
  T: Float64Array;
  BACK: Uint8Array;
  GCELL: Int32Array;
  GCOL: Uint32Array;
  Z: Float32Array; // height off the floor, and its speed
  VZ: Float32Array;
  /** Grains in flight. */
  n: number;
};

export const easeInOut = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

/** The grains, made on the first touch from the picture's pixels (SIZE x SIZE). */
export function makePowder(pixels: Uint32Array): Powder {
  const cellColor = new Uint32Array(COLS * COLS);
  const cellGrain = new Int32Array(COLS * COLS).fill(-1);
  let grains = 0;
  for (let cy = 0; cy < COLS; cy++) {
    for (let cx = 0; cx < COLS; cx++) {
      const c = pixels[(cy * CELL + (CELL >> 1)) * SIZE + cx * CELL + (CELL >> 1)];
      if (c >>> 24 > 40) {
        cellColor[cy * COLS + cx] = c;
        grains++;
      }
    }
  }
  return {
    cellColor,
    cellGrain,
    PX: new Float32Array(grains),
    PY: new Float32Array(grains),
    VX: new Float32Array(grains),
    VY: new Float32Array(grains),
    HX: new Float32Array(grains),
    HY: new Float32Array(grains),
    RX: new Float32Array(grains),
    RY: new Float32Array(grains),
    T: new Float64Array(grains),
    BACK: new Uint8Array(grains),
    GCELL: new Int32Array(grains),
    GCOL: new Uint32Array(grains),
    Z: new Float32Array(grains),
    VZ: new Float32Array(grains),
    n: 0,
  };
}

/** A grain in place leaves the picture with this speed; its cell is cleared. */
function lift(p: Powder, ci: number, vx: number, vy: number, vz: number, now: number, clearCell: CellPaint) {
  const { PX, PY, VX, VY, HX, HY, T, BACK, GCELL, GCOL, Z, VZ, cellColor, cellGrain } = p;
  const i = p.n++;
  const hx = (ci % COLS) * CELL;
  const hy = Math.floor(ci / COLS) * CELL;
  PX[i] = HX[i] = hx;
  PY[i] = HY[i] = hy;
  VX[i] = vx;
  VY[i] = vy;
  T[i] = now + Math.random() * STAGGER_MS;
  BACK[i] = 0;
  GCELL[i] = ci;
  // Powder is uneven: a third of the grains are fine dust, a little see-through.
  const c = cellColor[ci];
  GCOL[i] = Math.random() < 0.35 ? (c & 0x00ffffff) | (0x99 << 24) : c;
  Z[i] = 0;
  VZ[i] = vz;
  cellGrain[ci] = i;
  clearCell(hx, hy);
}

/** A grain is home: its cell of the picture is painted back, and it leaves the list. */
function settle(p: Powder, i: number, paintCell: CellPaint) {
  const { PX, PY, VX, VY, HX, HY, RX, RY, T, BACK, GCELL, GCOL, Z, VZ, cellGrain } = p;
  const hx = HX[i];
  const hy = HY[i];
  paintCell(hx, hy);
  cellGrain[GCELL[i]] = -1;
  const last = --p.n;
  if (i !== last) {
    PX[i] = PX[last];
    PY[i] = PY[last];
    VX[i] = VX[last];
    VY[i] = VY[last];
    HX[i] = HX[last];
    HY[i] = HY[last];
    RX[i] = RX[last];
    RY[i] = RY[last];
    T[i] = T[last];
    BACK[i] = BACK[last];
    GCELL[i] = GCELL[last];
    GCOL[i] = GCOL[last];
    Z[i] = Z[last];
    VZ[i] = VZ[last];
    cellGrain[GCELL[i]] = i;
  }
}

/** The hand at (x, y), moving at (hvx, hvy), in rangoli rendering px. */
export function push(p: Powder, x: number, y: number, hvx: number, hvy: number, reach: number, now: number, clearCell: CellPaint) {
  const { PX, PY, VX, VY, T, BACK, VZ, cellColor, cellGrain } = p;
  const r2 = reach * reach;
  // Grains already loose under the hand are flung again, and wait again.
  for (let i = 0; i < p.n; i++) {
    const dx = PX[i] - x;
    const dy = PY[i] - y;
    const d2 = dx * dx + dy * dy;
    if (d2 >= r2) continue;
    const d = Math.sqrt(d2) || 1;
    const k = 1 - d / reach;
    VX[i] += (dx / d) * KICK * k * 0.5 + hvx * CARRY * 0.5;
    VY[i] += (dy / d) * KICK * k * 0.5 + hvy * CARRY * 0.5;
    VZ[i] += LIFT * k * (0.4 + Math.random() * 0.6);
    T[i] = now + Math.random() * STAGGER_MS;
    BACK[i] = 0;
  }
  // Grains still in place under the hand are lifted out of the picture.
  const c0 = Math.max(0, Math.floor((x - reach) / CELL));
  const c1 = Math.min(COLS - 1, Math.floor((x + reach) / CELL));
  const r0 = Math.max(0, Math.floor((y - reach) / CELL));
  const r1 = Math.min(COLS - 1, Math.floor((y + reach) / CELL));
  for (let cy = r0; cy <= r1; cy++) {
    for (let cx = c0; cx <= c1; cx++) {
      const ci = cy * COLS + cx;
      if (!cellColor[ci] || cellGrain[ci] !== -1) continue;
      const dx = cx * CELL + CELL / 2 - x;
      const dy = cy * CELL + CELL / 2 - y;
      const d2 = dx * dx + dy * dy;
      if (d2 > r2) continue;
      const k = 1 - Math.sqrt(d2) / reach;
      const angle = Math.atan2(dy, dx) + (Math.random() - 0.5) * 1.1;
      // Most grains go a little way, a few go a long way: uneven, like real powder.
      const speed = KICK * (0.2 + k) * (0.25 + Math.random() * Math.random() * 1.6);
      // flicked up off the floor harder at the centre of the hand
      const vz = LIFT * (0.3 + k) * (0.5 + Math.random() * 0.8);
      lift(p, ci, Math.cos(angle) * speed + hvx * CARRY, Math.sin(angle) * speed + hvy * CARRY, vz, now, clearCell);
    }
  }
}

/** One frame of dt seconds: grains fly, land, skid, wait, then go home. */
export function step(p: Powder, dt: number, now: number, paintCell: CellPaint) {
  const { PX, PY, VX, VY, HX, HY, RX, RY, T, BACK, Z, VZ } = p;
  const air = Math.exp(-AIR * dt);
  for (let i = p.n - 1; i >= 0; i--) {
    const age = now - T[i];
    if (age < HOLD_MS) {
      if (Z[i] > 0 || VZ[i] > 0) {
        // In the air: a ballistic hop under gravity, with a little drag.
        VX[i] *= air;
        VY[i] *= air;
        VZ[i] -= GRAVITY * dt;
        Z[i] += VZ[i] * dt;
        if (Z[i] <= 0) {
          Z[i] = 0;
          if (-VZ[i] > BOUNCE_MIN) {
            // lands hard: a small bounce, and the floor takes some sideways speed
            VZ[i] = -VZ[i] * BOUNCE;
            VX[i] *= 0.75;
            VY[i] *= 0.75;
          } else VZ[i] = 0;
        }
      } else {
        // On the floor: it skids, and friction stops it.
        const sp = Math.hypot(VX[i], VY[i]);
        if (sp > 0) {
          const next = Math.max(0, sp - FRICTION * dt);
          const f = next / sp;
          VX[i] *= f;
          VY[i] *= f;
        }
      }
      PX[i] += VX[i] * dt;
      PY[i] += VY[i] * dt;
    } else {
      if (!BACK[i]) {
        BACK[i] = 1;
        RX[i] = PX[i];
        RY[i] = PY[i];
      }
      const k = Math.min(1, (age - HOLD_MS) / RETURN_MS);
      const e = easeInOut(k);
      PX[i] = RX[i] + (HX[i] - RX[i]) * e;
      PY[i] = RY[i] + (HY[i] - RY[i]) * e;
      Z[i] = Math.sin(Math.PI * k) * HOP; // a small hop home
      if (k >= 1) settle(p, i, paintCell); // swaps in a grain this loop has already moved
    }
  }
}

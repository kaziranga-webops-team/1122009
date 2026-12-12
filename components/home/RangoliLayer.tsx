"use client";

import { useEffect, useRef } from "react";

/*
 * The powder rangoli behind the hero postcard, and what a hand does to it.
 *
 * It turns slowly (one revolution every two minutes). Move the pointer over
 * it, or tap it on a phone, and the powder under the hand breaks into grains
 * that scatter away from it, swept the way the hand was moving. They can fly
 * well past the rangoli itself, over most of the hero: flying grains are
 * drawn on a layer that covers the whole hero section, not inside the
 * rangoli's square. They lie where they land for HOLD_MS, then each grain
 * flies back to its own place over RETURN_MS and the rangoli is whole again.
 * A hand on the postcard, or on a button, does not touch the powder.
 *
 * The powder behaves like powder: a touch flicks grains up off the floor
 * (on screen they rise and drop back), gravity brings them down, they bounce
 * a little and skid to a stop by friction. Every grain is one pixel, a third
 * of them a little see-through, so a sweep reads as a fine spray.
 *
 * At rest this is a plain <img>: it paints before any script runs and costs
 * nothing. The first touch turns the picture into grains: a <canvas> in the
 * rangoli's place shows the picture with holes where grains have left, and
 * the hero-wide layer shows the grains. When the last grain is home, the
 * image comes back and the loop stops. Under reduced motion nothing scatters.
 */

const SRC = "/images/hero/rangoli.webp";
/** The rendered rangoli is this many pixels square (scripts/draw-rangoli.cjs). */
const SIZE = 960;
/** One grain of powder: a 2 px cell of the rendering, drawn as one screen pixel. */
const CELL = 2;
const COLS = SIZE / CELL;
/** A hand's reach, in CSS pixels on screen, whatever the rangoli's size. */
const REACH_PX = 28;
/** How hard grains are flung sideways (rendering px per second, at the centre of the hand). */
const KICK = 820;
/** How much of the hand's own speed the grains take with them. */
const CARRY = 0.45;
/** How hard they are flicked up off the floor, px/s. */
const LIFT = 260;
/** Gravity, px/s². */
const GRAVITY = 1100;
/** Air drag per second, while airborne (light). */
const AIR = 1.1;
/** Sliding friction on the floor, px/s² (low enough that a hard flick skids a long way). */
const FRICTION = 760;
/** A grain landing faster than this bounces; the bounce keeps this much of the speed. */
const BOUNCE_MIN = 90;
const BOUNCE = 0.3;
/** How high a grain hops on its way home, px. */
const HOP = 22;
const HOLD_MS = 3000;
const RETURN_MS = 1400;
/** Grains do not all leave for home at once. */
const STAGGER_MS = 500;
/** Two pointer positions further apart in time than this are two strokes. */
const STROKE_GAP_MS = 150;

const matrixOf = (el: Element) => {
  const t = getComputedStyle(el).transform;
  return t && t !== "none" ? new DOMMatrix(t) : new DOMMatrix();
};

const easeInOut = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

export default function RangoliLayer() {
  const spinRef = useRef<HTMLDivElement>(null);
  const turnRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const spin = spinRef.current;
    const turn = turnRef.current;
    const img = imgRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    // The grains fly over the whole hero, so their layer belongs to the hero section.
    const host = spin?.closest("section") as HTMLElement | null;
    if (!spin || !turn || !img || !canvas || !ctx || !host) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

    // ── The hero-wide layer for flying grains ─────────────────────────
    // z 5: over the rangoli and the hero's ground, under the postcards (z 6)
    // and the words (z 10), so powder never lands on a picture or a line.
    const sky = document.createElement("canvas");
    sky.setAttribute("aria-hidden", "true");
    Object.assign(sky.style, { position: "absolute", inset: "0", width: "100%", height: "100%", pointerEvents: "none", zIndex: "5" });
    host.appendChild(sky);
    const sctx = sky.getContext("2d");
    let W = 0;
    let H = 0;
    let skyFrame: ImageData | null = null;
    let skyBuf: Uint32Array | null = null;
    let box: [number, number, number, number] | null = null; // grains' extent on the layer last frame
    const sizeSky = () => {
      W = host.clientWidth;
      H = host.clientHeight;
      if (!W || !H || !sctx) return;
      sky.width = W;
      sky.height = H;
      skyFrame = sctx.createImageData(W, H);
      skyBuf = new Uint32Array(skyFrame.data.buffer);
      box = null;
    };

    // ── The grains, made on the first touch ───────────────────────────
    let ready = false;
    let base: HTMLCanvasElement; // the picture, with holes where grains have left
    let bctx: CanvasRenderingContext2D;
    let cellColor: Uint32Array; // per cell; 0 = no powder
    let cellGrain: Int32Array; // per cell; -1 = at home
    // one entry per grain in flight (struct of arrays), in rangoli rendering px
    let PX: Float32Array, PY: Float32Array, VX: Float32Array, VY: Float32Array;
    let HX: Float32Array, HY: Float32Array, RX: Float32Array, RY: Float32Array;
    let T: Float64Array, BACK: Uint8Array, GCELL: Int32Array, GCOL: Uint32Array;
    let Z: Float32Array, VZ: Float32Array; // height off the floor, and its speed
    let n = 0;

    const init = () => {
      if (ready) return true;
      if (!img.complete || !img.naturalWidth) return false;
      base = document.createElement("canvas");
      base.width = base.height = SIZE;
      const b = base.getContext("2d", { willReadFrequently: true });
      if (!b) return false;
      bctx = b;
      bctx.drawImage(img, 0, 0, SIZE, SIZE);
      const pixels = new Uint32Array(bctx.getImageData(0, 0, SIZE, SIZE).data.buffer);
      cellColor = new Uint32Array(COLS * COLS);
      cellGrain = new Int32Array(COLS * COLS).fill(-1);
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
      PX = new Float32Array(grains);
      PY = new Float32Array(grains);
      VX = new Float32Array(grains);
      VY = new Float32Array(grains);
      HX = new Float32Array(grains);
      HY = new Float32Array(grains);
      RX = new Float32Array(grains);
      RY = new Float32Array(grains);
      T = new Float64Array(grains);
      BACK = new Uint8Array(grains);
      GCELL = new Int32Array(grains);
      GCOL = new Uint32Array(grains);
      Z = new Float32Array(grains);
      VZ = new Float32Array(grains);
      sizeSky();
      ready = true;
      return true;
    };

    const lift = (ci: number, vx: number, vy: number, vz: number, now: number) => {
      const i = n++;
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
      bctx.clearRect(hx, hy, CELL, CELL);
    };

    /** A grain is home: its cell of the picture is painted back, and it leaves the list. */
    const settle = (i: number) => {
      const hx = HX[i];
      const hy = HY[i];
      const k = img.naturalWidth / SIZE;
      bctx.drawImage(img, hx * k, hy * k, CELL * k, CELL * k, hx, hy, CELL, CELL);
      cellGrain[GCELL[i]] = -1;
      const last = --n;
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
    };

    // ── The hand ──────────────────────────────────────────────────────
    /** Screen point -> a point on the rangoli rendering (which is turning), and the px scale. */
    const toRangoli = (px: number, py: number) => {
      const r = spin.getBoundingClientRect();
      const w = spin.offsetWidth;
      if (!w) return null;
      // The slow turn and the arrival turn are about the same centre.
      const inv = matrixOf(spin).multiply(matrixOf(turn)).inverse();
      const v = inv.transformPoint(new DOMPoint(px - (r.left + r.width / 2), py - (r.top + r.height / 2)));
      return { x: (v.x / w + 0.5) * SIZE, y: (v.y / w + 0.5) * SIZE, scale: SIZE / w };
    };

    let hand: { x: number; y: number; t: number } | null = null;

    const push = (x: number, y: number, hvx: number, hvy: number, reach: number, now: number) => {
      const r2 = reach * reach;
      // Grains already loose under the hand are flung again, and wait again.
      for (let i = 0; i < n; i++) {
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
          lift(ci, Math.cos(angle) * speed + hvx * CARRY, Math.sin(angle) * speed + hvy * CARRY, vz, now);
        }
      }
    };

    // ── A frame ───────────────────────────────────────────────────────
    const step = (dt: number, now: number) => {
      const air = Math.exp(-AIR * dt);
      for (let i = n - 1; i >= 0; i--) {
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
          if (k >= 1) settle(i); // swaps in a grain this loop has already moved
        }
      }
    };

    const render = () => {
      // The picture, with its holes, turning with the rangoli.
      ctx.clearRect(0, 0, SIZE, SIZE);
      ctx.drawImage(base, 0, 0);
      if (!sctx || !skyBuf || !skyFrame) return;

      // The grains, in page space over the hero: rangoli px -> the turning
      // rangoli on screen -> the hero layer. Airborne grains rise on screen.
      const hb = host.getBoundingClientRect();
      const sb = spin.getBoundingClientRect();
      const w = spin.offsetWidth;
      const m = matrixOf(spin).multiply(matrixOf(turn));
      const k = w / SIZE;
      const ox = sb.left + sb.width / 2 - hb.left;
      const oy = sb.top + sb.height / 2 - hb.top;

      if (box) for (let y = box[1]; y < box[3]; y++) skyBuf.fill(0, y * W + box[0], y * W + box[2]);
      let x0 = W;
      let y0 = H;
      let x1 = 0;
      let y1 = 0;
      for (let i = 0; i < n; i++) {
        const lx = (PX[i] - SIZE / 2) * k;
        const ly = (PY[i] - SIZE / 2) * k;
        const x = Math.round(m.a * lx + m.c * ly + ox);
        const y = Math.round(m.b * lx + m.d * ly + oy - Z[i] * k * 0.7);
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        skyBuf[y * W + x] = GCOL[i];
        if (x < x0) x0 = x;
        if (y < y0) y0 = y;
        if (x + 1 > x1) x1 = x + 1;
        if (y + 1 > y1) y1 = y + 1;
      }
      const cur: [number, number, number, number] | null = x1 > x0 ? [x0, y0, x1, y1] : null;
      // Repaint what the grains cover now and what they covered a frame ago.
      const u = box && cur ? [Math.min(box[0], cur[0]), Math.min(box[1], cur[1]), Math.max(box[2], cur[2]), Math.max(box[3], cur[3])] : (box ?? cur);
      if (u) sctx.putImageData(skyFrame, 0, 0, u[0], u[1], u[2] - u[0], u[3] - u[1]);
      box = cur;
    };

    let onCanvas = false;
    const show = (canvasOn: boolean) => {
      if (onCanvas === canvasOn) return;
      onCanvas = canvasOn;
      canvas.style.opacity = canvasOn ? "1" : "0";
      img.style.opacity = canvasOn ? "0" : "1";
    };

    let raf = 0;
    let lastFrame = 0;
    let pending: { x: number; y: number } | null = null;

    const tick = (now: number) => {
      raf = 0;
      const dt = lastFrame ? Math.min(0.05, (now - lastFrame) / 1000) : 1 / 60;
      lastFrame = now;
      if (pending && init()) {
        const p = toRangoli(pending.x, pending.y);
        if (p) {
          let hvx = 0;
          let hvy = 0;
          if (hand && now - hand.t < STROKE_GAP_MS && now > hand.t) {
            const s = 1000 / (now - hand.t);
            hvx = Math.max(-2200, Math.min(2200, (p.x - hand.x) * s));
            hvy = Math.max(-2200, Math.min(2200, (p.y - hand.y) * s));
          }
          push(p.x, p.y, hvx, hvy, REACH_PX * p.scale, now);
          hand = { x: p.x, y: p.y, t: now };
        }
      }
      pending = null;
      if (!ready) return;
      step(dt, now);
      render();
      if (n > 0) {
        show(true);
        raf = requestAnimationFrame(tick);
      } else {
        show(false);
        lastFrame = 0;
      }
    };

    let inView = false;
    const onPointer = (e: PointerEvent) => {
      if (!inView || reduce.matches) return;
      const target = e.target as Element | null;
      if (target?.closest?.("[data-postcard], button, a")) {
        hand = null;
        return;
      }
      pending = { x: e.clientX, y: e.clientY };
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
    });
    io.observe(spin);
    const ro = new ResizeObserver(() => ready && sizeSky());
    ro.observe(host);
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("pointerdown", onPointer, { passive: true });
    return () => {
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("pointerdown", onPointer);
      cancelAnimationFrame(raf);
      sky.remove();
    };
  }, []);

  return (
    <div
      ref={spinRef}
      aria-hidden="true"
      // The page's one continuous motion; it stops for anyone who asks for
      // reduced motion (.kz-spin, app/styles/site/kz.css).
      className="kz-spin pointer-events-none absolute left-1/2 top-1/2 w-[108%] -translate-x-1/2 -translate-y-1/2"
      style={{ ["--d" as string]: "120s" }}
    >
      <div ref={turnRef} className="kz-burst-in relative">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img ref={imgRef} src={SRC} alt="" width={SIZE} height={SIZE} decoding="async" fetchPriority="low" className="block h-auto w-full" />
        <canvas ref={canvasRef} width={SIZE} height={SIZE} className="absolute inset-0 h-full w-full opacity-0" />
      </div>
    </div>
  );
}

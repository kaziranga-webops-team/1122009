"use client";

import { useEffect, useRef } from "react";
import { CELL, REACH_PX, SIZE, STROKE_GAP_MS } from "./constants";
import { makePowder, push, step, type Powder } from "./powder";

const matrixOf = (el: Element) => {
  const t = getComputedStyle(el).transform;
  return t && t !== "none" ? new DOMMatrix(t) : new DOMMatrix();
};

/**
 * The canvas loop behind RangoliLayer: the hero-wide layer for flying grains,
 * the hand, and the frames that run while any grain is away from home. The
 * physics itself is in powder.ts. Returns the refs RangoliLayer puts on its
 * turning wrapper, its picture and its canvas.
 */
export function useRangoliPowder() {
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
    let powder: Powder;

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
      powder = makePowder(pixels);
      sizeSky();
      ready = true;
      return true;
    };

    // A grain leaving takes its cell out of the picture; one coming home paints it back.
    const clearCell = (hx: number, hy: number) => bctx.clearRect(hx, hy, CELL, CELL);
    const paintCell = (hx: number, hy: number) => {
      const k = img.naturalWidth / SIZE;
      bctx.drawImage(img, hx * k, hy * k, CELL * k, CELL * k, hx, hy, CELL, CELL);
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

    // ── A frame ───────────────────────────────────────────────────────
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
      const { PX, PY, Z, GCOL, n } = powder;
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
          push(powder, p.x, p.y, hvx, hvy, REACH_PX * p.scale, now, clearCell);
          hand = { x: p.x, y: p.y, t: now };
        }
      }
      pending = null;
      if (!ready) return;
      step(powder, dt, now, paintCell);
      render();
      if (powder.n > 0) {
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

  return { spinRef, turnRef, imgRef, canvasRef };
}

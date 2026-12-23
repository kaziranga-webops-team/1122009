'use client';

import { useEffect, useRef } from 'react';
import { CONFETTI, useReducedMotionFlag } from '@/components/portal/fx/shared';

interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  turn: number;
  spin: number;
  flip: number;
  color: string;
  petal: boolean;
}

const LASTS_MS = 4200;
const PETALS = ['#f6b51e', '#f39c12', '#e8710a'];
const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)];

/** One throw from a corner, up and across the screen. */
function throwFrom(side: 'left' | 'right', w: number, h: number, count: number): Bit[] {
  return Array.from({ length: count }, () => {
    const petal = Math.random() < 0.45;
    const reach = (0.25 + Math.random() * 0.75) * Math.min(w, 900) * 0.018;
    return {
      x: side === 'left' ? -10 : w + 10,
      y: h * 0.72,
      vx: side === 'left' ? reach : -reach,
      vy: -(0.55 + Math.random() * 0.6) * Math.sqrt(h) * 0.72,
      size: petal ? 8 + Math.random() * 6 : 5 + Math.random() * 6,
      turn: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.24,
      flip: Math.random() * Math.PI * 2,
      color: petal ? pick(PETALS) : pick(CONFETTI),
      petal,
    };
  });
}

/**
 * A handful of marigold petals and gamosa-coloured paper thrown from both
 * lower corners when it mounts, the way a function is welcomed. One canvas,
 * drawn for four seconds and then cleared, so it costs nothing afterwards.
 * Purely for show: it takes no taps, and reduced motion gets none of it.
 */
export function Confetti({ className }: { className?: string }) {
  const reduce = useReducedMotionFlag();
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (reduce || !canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);

    const each = w < 640 ? 45 : 80;
    const bits = [...throwFrom('left', w, h, each), ...throwFrom('right', w, h, each)];
    const start = performance.now();
    let last = start;
    let frame = 0;

    const draw = (now: number) => {
      // Steps of a 60th of a second, so it looks the same on every screen.
      const step = Math.min((now - last) / 16.7, 3);
      last = now;
      const age = now - start;
      ctx.clearRect(0, 0, w, h);
      if (age > LASTS_MS) return;
      ctx.globalAlpha = Math.min(1, (LASTS_MS - age) / 900);
      for (const b of bits) {
        b.vx *= 0.985 ** step;
        b.vy = Math.min(b.vy + 0.42 * step, b.petal ? 2.6 : 3.8);
        b.x += (b.vx + Math.sin(b.flip) * 0.8) * step;
        b.y += b.vy * step;
        b.turn += b.spin * step;
        b.flip += 0.11 * step;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.turn);
        ctx.scale(1, 0.35 + Math.abs(Math.cos(b.flip)) * 0.65);
        ctx.fillStyle = b.color;
        if (b.petal) {
          ctx.beginPath();
          ctx.moveTo(-b.size, 0);
          ctx.quadraticCurveTo(0, -b.size * 0.8, b.size, 0);
          ctx.quadraticCurveTo(0, b.size * 0.8, -b.size, 0);
          ctx.fill();
        } else ctx.fillRect(-b.size / 2, -b.size / 3, b.size, b.size * 0.66);
        ctx.restore();
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [reduce]);

  if (reduce) return null;
  return <canvas ref={ref} aria-hidden="true" className={className ?? 'pointer-events-none fixed inset-0 h-full w-full'} />;
}

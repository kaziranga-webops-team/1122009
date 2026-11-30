"use client";

/*
 * A region's meetups as a deck of cinema tickets you can throw through.
 *
 * The physics follow KokonutUI's card stack ("Throw Deck", MIT,
 * https://kokonutui.com/docs/cards/card-stack): each card is a small spring
 * body stepped on requestAnimationFrame. Drag the top card and release it
 * fast or far enough and it is thrown along the release velocity; at the top
 * of its arc it swaps beneath the pile and springs home as the bottom card.
 * The previous button pulls the bottom card back out and lands it on top.
 * The loop sleeps whenever every card has settled.
 *
 * Restyled for the kz system (one colour per region, a poster window and a
 * single perforation) and
 * wired to framer-motion's reduced-motion preference, under which cards jump
 * straight to their places with no flight.
 */

import { type KeyboardEvent, type PointerEvent, useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { toDirectImageUrl, type MeetupRow } from "@/lib/api";
import { formatMeetupDate } from "@/lib/meetups";
import type { RegionPalette } from "@/components/meetups/regionColors";
import { meetupHosts } from "@/components/meetups/MeetupDetails";

/* ─── Physics ─────────────────────────────────────────────────────── */

// Resting pose of each slot: the top card straight, the ones under it with a
// fixed tilt, like a pile squared up by hand.
const TILTS = [0, -3, 2.2, -1.4];
const SLOT_Y = 10;
const SLOT_SCALE = 0.04;
const MAX_SLOT = TILTS.length - 1;

const MAX_DRAG_ROTATION = 18;
// A release throws when this fast (px/ms) or this far (share of card width).
const THROW_VELOCITY = 0.5;
const THROW_DISTANCE = 0.35;
// Pointer travel under this is a tap, which opens the card.
const TAP_SLOP = 5;
const VELOCITY_WINDOW = 90;

// Springs as stiffness / damping.
const HOME = { k: 420, c: 30 };
const FLIGHT = { k: 150, c: 15 };
const RETURN = { k: 240, c: 26 };
const TOP_Z = 1000;

type Phase = "rest" | "drag" | "out" | "return";
interface Pose {
  x: number;
  y: number;
  r: number;
  s: number;
}
interface Body extends Pose {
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
interface Drag {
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

function slotPose(depth: number): Pose {
  const d = Math.min(Math.max(depth, 0), MAX_SLOT);
  return { x: 0, y: d * SLOT_Y, r: TILTS[d] ?? 0, s: 1 - d * SLOT_SCALE };
}

const lerpPose = (a: Pose, b: Pose, t: number): Pose => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
  r: a.r + (b.r - a.r) * t,
  s: a.s + (b.s - a.s) * t,
});

const poseTransform = ({ x, y, r, s }: Pose) =>
  `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${r.toFixed(3)}deg) scale(${s.toFixed(4)})`;

function makeBody(depth: number): Body {
  const pose = slotPose(depth);
  return { ...pose, vx: 0, vy: 0, vr: 0, vs: 0, phase: "rest", out: pose, dx: 1, dy: 0, z: null, apexZ: null };
}

function springAxis(value: number, velocity: number, target: number, spring: { k: number; c: number }, dt: number) {
  const accel = -spring.k * (value - target) - spring.c * velocity;
  const v = velocity + accel * dt;
  return [value + v * dt, v] as const;
}

function stepBody(body: Body, target: Pose, dt: number) {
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

const isSettled = (b: Body, t: Pose) =>
  Math.abs(b.x - t.x) < 0.1 &&
  Math.abs(b.y - t.y) < 0.1 &&
  Math.abs(b.r - t.r) < 0.02 &&
  Math.abs(b.s - t.s) < 0.0005 &&
  Math.abs(b.vx) + Math.abs(b.vy) < 2 &&
  Math.abs(b.vr) < 1 &&
  Math.abs(b.vs) < 0.01;

/** How far along (ux, uy) a w×h card must travel to clear the pile. */
function clearance(w: number, h: number, ux: number, uy: number) {
  const along = Math.min(ux === 0 ? Infinity : w / Math.abs(ux), uy === 0 ? Infinity : h / Math.abs(uy));
  return along + 24;
}

function releaseVelocity(samples: Drag["samples"]) {
  const last = samples[samples.length - 1];
  const first = samples.find((s) => last && last.t - s.t <= VELOCITY_WINDOW);
  if (!first || !last || last.t - first.t < 8) return { vx: 0, vy: 0 };
  const dt = last.t - first.t;
  return { vx: (last.x - first.x) / dt, vy: (last.y - first.y) / dt };
}

const cardState = (phase: Phase) => (phase === "drag" ? "drag" : phase === "rest" ? "rest" : "fly");

/* ─── The deck ────────────────────────────────────────────────────── */

export default function RegionDeck({
  meetups,
  label,
  onOpen,
  palette,
  className = "",
}: {
  /** Already in the order the deck should deal them, top first. */
  meetups: MeetupRow[];
  /** The region, for the deck's accessible name. */
  label: string;
  onOpen: (m: MeetupRow) => void;
  /** The region's colours: every ticket in the deck wears them, and the panel's tint shows through the notches. */
  palette: RegionPalette;
  className?: string;
}) {
  const count = meetups.length;
  const [order, setOrder] = useState(() => meetups.map((_, i) => i));
  const reduceMotion = useReducedMotion();

  const orderRef = useRef(order);
  const bodies = useRef<Body[]>(meetups.map((_, i) => makeBody(i)));
  const nodes = useRef<(HTMLButtonElement | null)[]>([]);
  const drag = useRef<Drag | null>(null);
  // 0–1: how close the current drag is to a throw; the card beneath rises to meet it.
  const progress = useRef(0);
  const raf = useRef(0);
  const last = useRef(0);
  const reduced = useRef(false);
  const suppressClick = useRef(false);
  const focusTop = useRef(false);
  reduced.current = reduceMotion === true;

  const write = useCallback((index: number, depth: number) => {
    const node = nodes.current[index];
    const body = bodies.current[index];
    if (!node || !body) return;
    node.style.transform = poseTransform(body);
    node.style.zIndex = String(body.z ?? orderRef.current.length - depth);
    const state = cardState(body.phase);
    if (node.dataset.state !== state) node.dataset.state = state;
  }, []);

  const targetFor = useCallback((body: Body, depth: number): Pose => {
    if (body.phase === "out") return body.out;
    const pose = slotPose(depth);
    if (depth > 0 && progress.current > 0) return lerpPose(pose, slotPose(depth - 1), progress.current * 0.6);
    return pose;
  }, []);

  const advance = useCallback(
    (index: number, depth: number, dt: number) => {
      const body = bodies.current[index];
      if (!body) return false;
      if (body.phase === "drag") {
        write(index, depth);
        return true;
      }
      if (reduced.current && body.phase === "out") {
        body.phase = "rest";
        body.z = null;
      }
      const target = targetFor(body, depth);
      if (reduced.current) Object.assign(body, target, { vx: 0, vy: 0, vr: 0, vs: 0 });
      else stepBody(body, target, dt);
      // Top of the arc: stop travelling outward, take the new layer while
      // clear of the pile, and head home.
      if (body.phase === "out" && body.vx * body.dx + body.vy * body.dy <= 0) {
        body.phase = "return";
        body.z = body.apexZ;
      }
      const settled = isSettled(body, target);
      if (settled && body.phase !== "out") {
        body.phase = "rest";
        body.z = null;
      }
      write(index, depth);
      return !settled;
    },
    [targetFor, write],
  );

  const tick = useCallback(
    (now: number) => {
      const dt = Math.min((now - last.current) / 1000, 1 / 30);
      last.current = now;
      let active = false;
      orderRef.current.forEach((index, depth) => {
        if (advance(index, depth, dt)) active = true;
      });
      raf.current = active ? requestAnimationFrame(tick) : 0;
    },
    [advance],
  );

  const kick = useCallback(() => {
    if (raf.current) return;
    last.current = performance.now();
    raf.current = requestAnimationFrame(tick);
  }, [tick]);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  // A different number of cards starts a fresh, squared-up pile.
  useEffect(() => {
    if (orderRef.current.length === count) return;
    const next = Array.from({ length: count }, (_, i) => i);
    bodies.current = next.map((i) => makeBody(i));
    orderRef.current = next;
    setOrder(next);
    kick();
  }, [count, kick]);

  const commitOrder = useCallback(
    (next: number[]) => {
      orderRef.current = next;
      setOrder(next);
      kick();
    },
    [kick],
  );

  /** Throws the top card along (vx, vy) px/ms; false when there is nothing to throw it behind. */
  const throwTop = useCallback(
    (vx: number, vy: number, fx: number, fy: number) => {
      const current = orderRef.current;
      const index = current[0];
      if (index === undefined || current.length < 2) return false;
      const body = bodies.current[index];
      if (!body) return false;
      const node = nodes.current[index];
      const speed = Math.hypot(vx, vy);
      const rawX = speed > 0.05 ? vx : fx;
      const rawY = speed > 0.05 ? vy : fy;
      const norm = Math.hypot(rawX, rawY) || 1;
      const ux = rawX / norm;
      const uy = rawY / norm;
      const distance = clearance(node?.offsetWidth ?? 272, node?.offsetHeight ?? 400, ux, uy) + Math.min(speed * 50, 90);
      const launch = Math.max(speed, 0.9) * 1000;
      body.phase = "out";
      body.dx = ux;
      body.dy = uy;
      body.out = { x: ux * distance, y: uy * distance, r: Math.max(-40, Math.min(40, body.r + ux * 26)), s: 1 };
      body.vx = ux * launch;
      body.vy = uy * launch;
      body.vr += ux * launch * 0.05;
      body.z = TOP_Z;
      body.apexZ = null;
      commitOrder([...current.slice(1), index]);
      return true;
    },
    [commitOrder],
  );

  /** The bottom card slips out to the left, swaps on top at its apex and lands as the new top card. */
  const bringBack = useCallback(() => {
    const current = orderRef.current;
    const index = current[current.length - 1];
    if (index === undefined || current.length < 2) return;
    const body = bodies.current[index];
    if (!body) return;
    const node = nodes.current[index];
    const ux = -0.97;
    const uy = -0.24;
    const distance = clearance(node?.offsetWidth ?? 272, node?.offsetHeight ?? 400, ux, uy) + 20;
    body.phase = "out";
    body.dx = ux;
    body.dy = uy;
    body.out = { x: ux * distance, y: uy * distance, r: -16, s: 1 };
    body.vx = ux * 1100;
    body.vy = uy * 1100;
    body.z = 0;
    body.apexZ = TOP_Z - 1;
    commitOrder([index, ...current.slice(0, -1)]);
  }, [commitOrder]);

  const cycle = useCallback(
    (direction: 1 | -1) => {
      if (direction === 1) throwTop(1.3, -0.35, 1, 0);
      else bringBack();
    },
    [throwTop, bringBack],
  );

  // Keyboard focus follows whichever card is now on top.
  useEffect(() => {
    if (!focusTop.current) return;
    focusTop.current = false;
    const top = order[0];
    if (top !== undefined) nodes.current[top]?.focus({ preventScroll: true });
  }, [order]);

  const onPointerDown = (event: PointerEvent<HTMLButtonElement>, index: number) => {
    suppressClick.current = false;
    if (drag.current || orderRef.current[0] !== index) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const body = bodies.current[index];
    if (!body) return;
    const node = event.currentTarget;
    const rect = node.getBoundingClientRect();
    node.setPointerCapture(event.pointerId);
    drag.current = {
      pointerId: event.pointerId,
      index,
      startX: event.clientX,
      startY: event.clientY,
      baseX: body.x,
      baseY: body.y,
      width: node.offsetWidth,
      lever: event.clientY - rect.top < rect.height / 2 ? 1 : -1,
      moved: false,
      samples: [{ t: event.timeStamp, x: event.clientX, y: event.clientY }],
    };
  };

  const onPointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId) return;
    const dx = event.clientX - current.startX;
    const dy = event.clientY - current.startY;
    if (!current.moved) {
      if (Math.hypot(dx, dy) < TAP_SLOP) return;
      // A mostly vertical swipe on touch is a page scroll: let the card go.
      if (event.pointerType !== "mouse" && Math.abs(dy) > Math.abs(dx)) {
        drag.current = null;
        if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
        return;
      }
    }
    const body = bodies.current[current.index];
    if (!body) return;
    current.moved = true;
    current.samples.push({ t: event.timeStamp, x: event.clientX, y: event.clientY });
    if (current.samples.length > 24) current.samples.shift();
    body.phase = "drag";
    body.x = current.baseX + dx;
    body.y = current.baseY + dy;
    body.s = 1;
    // Pivot at the bottom edge: the top half swings out one way, the bottom the other.
    body.r = Math.max(-1, Math.min(1, body.x / current.width)) * MAX_DRAG_ROTATION * current.lever;
    body.vx = body.vy = body.vr = body.vs = 0;
    progress.current = Math.min(Math.hypot(body.x, body.y) / (current.width * THROW_DISTANCE), 1);
    kick();
  };

  const onPointerUp = (event: PointerEvent<HTMLButtonElement>, cancelled = false) => {
    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId) return;
    drag.current = null;
    progress.current = 0;
    const body = bodies.current[current.index];
    if (!body || !current.moved) {
      kick();
      return;
    }
    if (cancelled) {
      body.phase = "rest";
      kick();
      return;
    }
    suppressClick.current = true;
    const { vx, vy } = releaseVelocity(current.samples);
    const speed = Math.hypot(vx, vy);
    const distance = Math.hypot(body.x, body.y);
    // A flick back toward the pile is a change of mind, not a throw.
    const heading = distance > 0 ? (vx * body.x + vy * body.y) / distance : 0;
    const fast = speed > THROW_VELOCITY && heading > -0.2;
    const far = distance > current.width * THROW_DISTANCE && heading > -0.3;
    if ((fast || far) && throwTop(vx, vy, body.x / (distance || 1), body.y / (distance || 1))) return;
    // Spring home, carrying the release velocity into the spring.
    body.phase = "rest";
    body.vx = vx * 1000;
    body.vy = vy * 1000;
    body.vr = ((vx * 1000) / current.width) * MAX_DRAG_ROTATION * current.lever;
    kick();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    suppressClick.current = false;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      focusTop.current = true;
      cycle(1);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      focusTop.current = true;
      cycle(-1);
    }
  };

  if (!count) return null;
  const topIndex = order[0] ?? 0;
  const top = meetups[topIndex];
  const many = count > 1;
  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <div className={`flex flex-col items-center ${className}`}>
      <section
        aria-label={`${label}: ${count} meetup ${count === 1 ? "ticket" : "tickets"}.${many ? " Drag the top ticket away, or use the arrow keys, to deal the next." : ""} Press Enter to open one.`}
        aria-roledescription="card deck"
        className="relative aspect-[2/3] w-[min(17rem,calc(100%-4rem))]"
      >
        {meetups.map((m, index) => {
          const depth = order.indexOf(index);
          const isTop = depth === 0;
          const date = formatMeetupDate(m.Date) || "date to come";
          return (
            <button
              key={`${m.Date}|${m.Venue}|${index}`}
              ref={(node) => {
                nodes.current[index] = node;
              }}
              type="button"
              aria-label={`${m.Venue || "Meetup"}, ${date}. Open details`}
              data-state="rest"
              inert={!isTop}
              tabIndex={isTop ? 0 : -1}
              onClick={() => {
                if (suppressClick.current) {
                  suppressClick.current = false;
                  return;
                }
                if (orderRef.current[0] === index) onOpen(m);
              }}
              onKeyDown={onKeyDown}
              onPointerDown={(e) => onPointerDown(e, index)}
              onPointerMove={onPointerMove}
              onPointerUp={(e) => onPointerUp(e)}
              onPointerCancel={(e) => onPointerUp(e, true)}
              onLostPointerCapture={(e) => onPointerUp(e, true)}
              style={{ transform: poseTransform(slotPose(index)), zIndex: count - index }}
              className={`absolute inset-0 origin-bottom touch-pan-y select-none rounded-[10px] text-left outline-none will-change-transform [-webkit-tap-highlight-color:transparent] shadow-[0_1px_2px_rgba(28,19,12,0.12),0_10px_20px_-12px_rgba(28,19,12,0.4)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#e3a936] data-[state=drag]:shadow-[0_24px_40px_-16px_rgba(28,19,12,0.5)] data-[state=fly]:shadow-[0_24px_40px_-16px_rgba(28,19,12,0.5)] ${
                isTop && many ? "cursor-grab data-[state=drag]:cursor-grabbing" : ""
              }`}
            >
              <TicketFace meetup={m} palette={palette} showImage={depth >= 0 && depth <= MAX_SLOT} />
            </button>
          );
        })}
      </section>

      {/* Below the deck: previous, where we are, next. */}
      <div className="mt-10 flex w-[min(17rem,calc(100%-4rem))] items-center justify-between gap-2">
        <DeckButton label={`Previous ${label} meetup`} disabled={!many} onClick={() => cycle(-1)} palette={palette}>
          <ArrowLeft size={18} />
        </DeckButton>
        <p aria-live="polite" aria-atomic="true" className="min-w-0 text-center">
          <span className="kz-sign block text-[1.05rem] tabular-nums" style={{ color: palette.deep }}>
            {pad(topIndex + 1)} <span className="opacity-70">/ {pad(count)}</span>
          </span>
          <span className="sr-only">
            {top ? `: ${top.Venue}, ${formatMeetupDate(top.Date) || "date to come"}` : ""}
          </span>
        </p>
        <DeckButton label={`Next ${label} meetup`} disabled={!many} onClick={() => cycle(1)} palette={palette}>
          <ArrowRight size={18} />
        </DeckButton>
      </div>
    </div>
  );
}

function DeckButton({ label, disabled, onClick, palette, children }: { label: string; disabled: boolean; onClick: () => void; palette: RegionPalette; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      style={{ background: palette.base, color: palette.onBase }}
      className="kz-focus grid h-11 w-11 shrink-0 place-items-center rounded-full transition-transform enabled:hover:-translate-y-0.5 enabled:active:scale-95 disabled:opacity-35"
    >
      {children}
    </button>
  );
}

/**
 * One ticket, kept plain: the poster, a single perforation with a notch at
 * each end, then the venue (Yatra), the date (Akasha) and one detail line
 * (Mukta). Every ticket in a deck is its region's colour.
 */
function TicketFace({
  meetup,
  palette,
  showImage,
}: {
  meetup: MeetupRow;
  palette: RegionPalette;
  /** Only the cards near the top load their poster. */
  showImage: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const src = meetup.Poster?.trim() && !/canva\.(com|link)\//.test(meetup.Poster) ? toDirectImageUrl(meetup.Poster.trim(), 640) : "";
  const date = formatMeetupDate(meetup.Date) || "Date to come";
  const hosts = meetupHosts(meetup);
  const place = (meetup.City || "").trim();
  const title = meetup.Venue || place || "A Kaziranga meetup";
  const detail = hosts.length ? `Hosted by @${hosts.join(", @")}` : place;

  return (
    <span className="pointer-events-none flex h-full flex-col overflow-hidden rounded-[10px] border bg-[#fffdf8]" style={{ borderColor: `${palette.deep}33` }}>
      <span className="relative block min-h-0 flex-1 overflow-hidden" style={{ background: palette.tint }}>
        {src && showImage && !failed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" draggable={false} decoding="async" onError={() => setFailed(true)} className="absolute inset-0 h-full w-full object-cover object-top" />
        ) : (
          <span className="absolute inset-0 grid place-items-center p-5 text-center" style={{ background: palette.base }}>
            <span className="kz-display text-[1.5rem] leading-tight" style={{ color: palette.onBase }}>
              {place || title}
            </span>
          </span>
        )}
      </span>

      {/* the one perforation, with a notch at each end */}
      <span aria-hidden="true" className="relative block h-0 shrink-0">
        <span className="absolute inset-x-4 top-0 border-t-2 border-dashed" style={{ borderColor: `${palette.deep}40` }} />
        <span className="absolute -left-2 top-0 h-4 w-4 -translate-y-1/2 rounded-full" style={{ background: palette.tint }} />
        <span className="absolute -right-2 top-0 h-4 w-4 -translate-y-1/2 rounded-full" style={{ background: palette.tint }} />
      </span>

      <span className="block shrink-0 px-4 pb-3.5 pt-3" style={{ color: palette.deep }}>
        <span className="kz-display line-clamp-2 block text-[1.12rem] leading-snug">{title}</span>
        <span className="mt-1.5 flex items-baseline justify-between gap-3">
          <span className="kz-sign shrink-0 text-[0.9rem] tabular-nums">{date}</span>
          {detail && <span className="min-w-0 truncate text-[0.8rem] opacity-80">{detail}</span>}
        </span>
      </span>
    </span>
  );
}

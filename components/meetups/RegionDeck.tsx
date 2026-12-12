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
 * Tapping the top ticket turns it over, in place, to the meetup's Instagram
 * post (no pop-up). The post loads only then, so the pile itself costs no
 * more than its posters.
 *
 * Shadows: one soft shadow under the whole pile and a hairline on the top
 * ticket. The tickets underneath carry none — thirty of them stacked on the
 * same spot used to add up to a dark smudge. A ticket in the hand or in
 * flight is a floating layer and gets the lifted shadow.
 *
 * Restyled for the kz system (one colour per region, a poster window and a
 * single perforation) and
 * wired to framer-motion's reduced-motion preference, under which cards jump
 * straight to their places with no flight.
 */

import { type KeyboardEvent, type PointerEvent, useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, Loader2, MapPin, RotateCcw } from "lucide-react";
import { FaInstagram } from "react-icons/fa";
import { toDirectImageUrl, type MeetupRow } from "@/lib/content/api";
import { formatMeetupDate, instagramEmbedUrl, meetupHosts } from "@/lib/meetups/meetups";
import type { RegionPalette } from "@/components/meetups/regionColors";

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
  onShowOnMap,
  palette,
  className = "",
}: {
  /** Already in the order the deck should deal them, top first. */
  meetups: MeetupRow[];
  /** The region, for the deck's accessible name. */
  label: string;
  /** Takes the visitor to this meetup on the map; undefined for one the map cannot place. */
  onShowOnMap?: (m: MeetupRow) => (() => void) | undefined;
  /** The region's colours: every ticket in the deck wears them, and the panel's tint shows through the notches. */
  palette: RegionPalette;
  className?: string;
}) {
  const count = meetups.length;
  const [order, setOrder] = useState(() => meetups.map((_, i) => i));
  /** The ticket turned over to its post, by index into `meetups`. */
  const [flipped, setFlipped] = useState<number | null>(null);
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
      // A turned-over ticket goes back on its face before the pile moves.
      setFlipped(null);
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
  const turned = flipped != null && flipped === topIndex ? meetups[flipped] : null;

  /** Face up again; `refocus` returns keyboard focus to the ticket (not after a tap elsewhere, which put focus where it wanted it). */
  const turnBack = (refocus: boolean) => {
    setFlipped(null);
    if (refocus) requestAnimationFrame(() => nodes.current[topIndex]?.focus({ preventScroll: true }));
  };

  return (
    <div className={`flex flex-col items-center ${className}`}>
      {/* Previous and next sit out at the panel's edges, level with the
          middle of the ticket: clear of the pile, so a thrown ticket never
          lands on them, and clear of a post's own photo arrows. */}
      <div className="flex w-full items-center justify-between gap-1">
      {many ? (
        <DeckButton dir="prev" label={`Previous ${label} meetup`} onClick={() => cycle(-1)} palette={palette} />
      ) : (
        <span aria-hidden="true" className="w-11 shrink-0" />
      )}
      <section
        aria-label={`${label}: ${count} meetup ${count === 1 ? "ticket" : "tickets"}.${many ? " Drag the top ticket away, or use the arrow keys, to deal the next." : ""} Press Enter to open one.`}
        aria-roledescription="card deck"
        // Every ticket sits in the same grid cell, so the pile is as tall as
        // its tallest ticket without measuring anything: each ticket's height
        // follows its own poster's shape. They line up along the bottom, so a
        // taller ticket underneath shows a strip of poster above the pile
        // rather than its text below it.
        className="relative grid w-[min(15rem,calc(100%-7rem))]"
      >
        {/* The pile's one shadow, under its bottom ticket. */}
        <span
          aria-hidden="true"
          className="pointer-events-none col-start-1 row-start-1 rounded-[10px] shadow-[0_22px_30px_-20px_rgba(28,19,12,0.55)]"
          style={{ transform: poseTransform(slotPose(Math.min(count - 1, MAX_SLOT))), zIndex: 0 }}
        />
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
              aria-label={`${m.Venue || "Meetup"}, ${date}. Show its Instagram post`}
              data-state="rest"
              inert={!isTop || flipped === index}
              tabIndex={isTop ? 0 : -1}
              onClick={() => {
                if (suppressClick.current) {
                  suppressClick.current = false;
                  return;
                }
                if (orderRef.current[0] === index) setFlipped(index);
              }}
              onKeyDown={onKeyDown}
              onPointerDown={(e) => onPointerDown(e, index)}
              onPointerMove={onPointerMove}
              onPointerUp={(e) => onPointerUp(e)}
              onPointerCancel={(e) => onPointerUp(e, true)}
              onLostPointerCapture={(e) => onPointerUp(e, true)}
              style={{ transform: poseTransform(slotPose(index)), zIndex: count - index }}
              className={`relative col-start-1 row-start-1 self-end origin-bottom touch-pan-y select-none rounded-[10px] text-left outline-none will-change-transform [-webkit-tap-highlight-color:transparent] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#e3a936] data-[state=drag]:shadow-[0_24px_40px_-16px_rgba(28,19,12,0.5)] data-[state=fly]:shadow-[0_24px_40px_-16px_rgba(28,19,12,0.5)] ${
                isTop ? "shadow-[0_1px_2px_rgba(28,19,12,0.12)]" : ""
              } ${isTop && many ? "cursor-grab data-[state=drag]:cursor-grabbing" : ""}`}
            >
              {/* Turns edge-on while its post turns face-up over it. */}
              <span
                className="block transition-[transform,opacity] duration-150 ease-in"
                style={
                  flipped === index
                    ? reduceMotion
                      ? { opacity: 0 }
                      : { transform: "perspective(900px) rotateY(90deg)" }
                    : undefined
                }
              >
                <TicketFace meetup={m} palette={palette} showImage={depth >= 0 && depth <= MAX_SLOT} />
              </span>
            </button>
          );
        })}

        <AnimatePresence>
          {turned && (
            <PostSide
              key={flipped}
              meetup={turned}
              palette={palette}
              reduce={!!reduceMotion}
              onBack={turnBack}
              onShowOnMap={onShowOnMap?.(turned)}
            />
          )}
        </AnimatePresence>

      </section>
      {many ? (
        <DeckButton dir="next" label={`Next ${label} meetup`} onClick={() => cycle(1)} palette={palette} />
      ) : (
        <span aria-hidden="true" className="w-11 shrink-0" />
      )}
      </div>

      {/* Where we are in the pile. */}
      <p aria-live="polite" aria-atomic="true" className="mt-10 text-center">
        <span className="kz-sign block text-[1rem] tabular-nums" style={{ color: palette.deep }}>
          {pad(topIndex + 1)} <span className="opacity-70">/ {pad(count)}</span>
        </span>
        <span className="sr-only">
          {top ? `: ${top.Venue}, ${formatMeetupDate(top.Date) || "date to come"}` : ""}
        </span>
      </p>
    </div>
  );
}

/** Previous / next: a plain arrow in a circle of the region's colour. */
function DeckButton({ dir, label, onClick, palette }: { dir: "prev" | "next"; label: string; onClick: () => void; palette: RegionPalette }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      style={{ background: palette.base, color: palette.onBase }}
      className="kz-focus grid h-11 w-11 shrink-0 place-items-center rounded-full transition-transform duration-150 hover:scale-105 active:scale-95"
    >
      {dir === "prev" ? <ArrowLeft size={18} /> : <ArrowRight size={18} />}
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
  /** The poster's own width ÷ height, so the ticket takes its shape; 4:5 until it loads. */
  const [ratio, setRatio] = useState(0.8);
  const src = meetup.Poster?.trim() && !/canva\.(com|link)\//.test(meetup.Poster) ? toDirectImageUrl(meetup.Poster.trim(), 640) : "";
  const date = formatMeetupDate(meetup.Date) || "Date to come";
  const hosts = meetupHosts(meetup);
  const place = (meetup.City || "").trim();
  const title = meetup.Venue || place || "A Kaziranga meetup";
  const detail = hosts.length ? `Hosted by @${hosts.join(", @")}` : place;

  return (
    <span className="pointer-events-none flex flex-col overflow-hidden rounded-[10px] border bg-[#fffdf8]" style={{ borderColor: `${palette.deep}33` }}>
      <span className="relative block overflow-hidden" style={{ background: palette.tint, aspectRatio: ratio }}>
        {src && showImage && !failed ? (
          // The poster is shown whole, never cropped: posters carry the date,
          // venue and time in their artwork. The ticket takes the poster's
          // shape; only an unusually long or wide one (outside the clamp) has
          // room left over, which a soft blurred copy of it fills.
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" aria-hidden="true" draggable={false} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-lg" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={src}
              alt=""
              draggable={false}
              loading="lazy"
              decoding="async"
              onLoad={(e) => {
                const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
                if (w && h) setRatio(Math.min(1.2, Math.max(0.6, w / h)));
              }}
              onError={() => setFailed(true)}
              className="absolute inset-0 h-full w-full object-contain"
            />
          </>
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
        <span className="kz-display line-clamp-2 block text-[1rem] leading-snug">{title}</span>
        <span className="mt-1.5 flex items-center justify-between gap-3">
          <span className="kz-sign shrink-0 text-[0.9rem] tabular-nums">{date}</span>
          {detail && <span className="min-w-0 flex-1 truncate text-right text-[0.8rem] opacity-80">{detail}</span>}
          {/* Says the ticket has a post on its back. */}
          {instagramEmbedUrl(meetup["Instagram Post"]) && <FaInstagram aria-hidden="true" size={13} className="shrink-0 opacity-70" />}
        </span>
      </span>
    </span>
  );
}

/** The narrowest width Instagram's embedded post lays out at, plus its border. */
const POST_WIDTH = 328;
/** A turned ticket left alone this long turns face up again. */
const IDLE_MS = 4000;

/**
 * The back of a ticket: the meetup's Instagram post, live, so its photos can
 * be swiped right here. While it is showing, a swipe moves the photos, not
 * the pile; the turn-back button (or Escape) puts the ticket face up again.
 * Instagram's frame cannot tell us when a post was deleted or made private,
 * so "Open in Instagram" is always there as the way out.
 */
function PostSide({
  meetup,
  palette,
  reduce,
  onBack,
  onShowOnMap,
}: {
  meetup: MeetupRow;
  palette: RegionPalette;
  reduce: boolean;
  onBack: (refocus: boolean) => void;
  onShowOnMap?: () => void;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const link = (meetup["Instagram Post"] || "").trim();
  const embed = instagramEmbedUrl(link);
  const [loaded, setLoaded] = useState(false);
  const backRef = useRef<HTMLButtonElement>(null);
  // Instagram lays its post out no narrower than ~326 px; a ticket is
  // narrower, so the post is drawn at that width and scaled down to fit
  // rather than scrolling sideways inside the ticket.
  const frameRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setBox({ w: entry.contentRect.width, h: entry.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const scale = box.w ? Math.min(1, box.w / POST_WIDTH) : 1;

  // The post's frame says how tall it is (a MEASURE message). Drawn at that
  // full height it has no scrollbars of its own; the ticket's back scrolls
  // instead, with its bar hidden. Until it reports, it fills the back.
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [postH, setPostH] = useState(0);
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== "https://www.instagram.com" || e.source !== iframeRef.current?.contentWindow) return;
      try {
        const data = typeof e.data === "string" ? JSON.parse(e.data) : e.data;
        const h = Number(data?.details?.height);
        if (data?.type === "MEASURE" && h > 0) setPostH(h);
      } catch {
        // Not one of Instagram's messages.
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);
  const frameH = postH || box.h / scale;

  // The ticket turns back by itself: at a tap anywhere outside it, or after
  // IDLE_MS left alone. It waits while the pointer is over it or the post
  // has focus (a tap inside Instagram's frame moves focus into it, which is
  // the only sign of use the frame lets through), and every scroll of the
  // post starts the wait again.
  const onBackRef = useRef(onBack);
  onBackRef.current = onBack;
  const hovered = useRef(false);
  const idle = useRef<number | undefined>(undefined);
  const arm = useCallback(() => {
    window.clearTimeout(idle.current);
    // Only the post's own frame holds the wait: the turn-back button has
    // focus from the start, for keyboard users, and must not hold it.
    if (hovered.current || document.activeElement === iframeRef.current) return;
    idle.current = window.setTimeout(() => onBackRef.current(false), IDLE_MS);
  }, []);
  useEffect(() => {
    arm();
    const onDown = (e: globalThis.PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) onBackRef.current(false);
    };
    // Focus moving into the post's frame shows up here as the page losing it.
    const onFocusChange = () => window.setTimeout(arm, 0);
    document.addEventListener("pointerdown", onDown, true);
    window.addEventListener("blur", onFocusChange);
    window.addEventListener("focus", onFocusChange);
    return () => {
      window.clearTimeout(idle.current);
      document.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("blur", onFocusChange);
      window.removeEventListener("focus", onFocusChange);
    };
  }, [arm]);
  const title = meetup.Venue || meetup.City || "A Kaziranga meetup";
  const poster = meetup.Poster?.trim() && !/canva\.(com|link)\//.test(meetup.Poster) ? toDirectImageUrl(meetup.Poster.trim(), 640) : "";

  useEffect(() => {
    backRef.current?.focus({ preventScroll: true });
  }, []);

  const iconButton =
    "kz-focus grid h-11 w-11 shrink-0 place-items-center rounded-full transition-colors hover:bg-black/10";

  return (
    <motion.div
      ref={rootRef}
      role="group"
      aria-label={`${title}: Instagram post`}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onBack(true);
        } else arm();
      }}
      onPointerEnter={() => {
        hovered.current = true;
        arm();
      }}
      onPointerLeave={() => {
        hovered.current = false;
        arm();
      }}
      onBlur={() => window.setTimeout(arm, 0)}
      className="absolute inset-0 flex flex-col overflow-hidden rounded-[10px] border bg-white shadow-[0_1px_2px_rgba(28,19,12,0.12)]"
      style={{ zIndex: TOP_Z + 10, borderColor: `${palette.deep}33`, transformPerspective: 900 }}
      initial={reduce ? { opacity: 0 } : { rotateY: -90 }}
      animate={reduce ? { opacity: 1 } : { rotateY: 0, transition: { duration: 0.15, delay: 0.15, ease: "easeOut" } }}
      exit={reduce ? { opacity: 0 } : { rotateY: -90, transition: { duration: 0.12, ease: "easeIn" } }}
    >
      <div className="flex shrink-0 items-center gap-0.5 px-1" style={{ background: palette.base, color: palette.onBase }}>
        <button ref={backRef} type="button" onClick={() => onBack(true)} aria-label="Turn the ticket back" className={iconButton}>
          <RotateCcw size={17} />
        </button>
        <span className="kz-sign min-w-0 flex-1 truncate px-1 text-[0.85rem] tabular-nums">{formatMeetupDate(meetup.Date) || "Date to come"}</span>
        {onShowOnMap && (
          <button type="button" onClick={onShowOnMap} aria-label="Show on the map" title="Show on the map" className={iconButton}>
            <MapPin size={17} />
          </button>
        )}
        {link && (
          <a href={link} target="_blank" rel="noopener noreferrer" aria-label="Open in Instagram" title="Open in Instagram" className={iconButton}>
            <FaInstagram size={17} />
          </a>
        )}
      </div>

      <div ref={frameRef} className="relative min-h-0 flex-1 overflow-hidden" style={{ background: palette.tint }}>
        {embed ? (
          <>
            {!loaded && (
              <span className="absolute inset-0 grid place-items-center" style={{ color: palette.deep }}>
                <Loader2 size={22} className="animate-spin" />
              </span>
            )}
            <div onScroll={arm} className="absolute inset-0 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <div className="relative" style={{ height: frameH * scale }}>
                <iframe
                  ref={iframeRef}
                  src={embed}
                  title={`Instagram post: ${title}`}
                  scrolling="no"
                  onLoad={() => setLoaded(true)}
                  allow="encrypted-media; picture-in-picture; clipboard-write"
                  style={{ width: POST_WIDTH, height: frameH, transform: `scale(${scale})`, transformOrigin: "0 0" }}
                  className={`absolute left-0 top-0 border-0 bg-white transition-opacity duration-200 ${loaded ? "opacity-100" : "opacity-0"}`}
                />
              </div>
            </div>
          </>
        ) : (
          <div className="absolute inset-0 flex flex-col">
            {poster && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={poster} alt="" className="min-h-0 w-full flex-1 object-contain" />
            )}
            <p className="shrink-0 px-4 py-3 text-center text-[0.85rem]" style={{ color: palette.deep }}>
              No Instagram post for this meetup yet.
            </p>
          </div>
        )}
      </div>
    </motion.div>
  );
}

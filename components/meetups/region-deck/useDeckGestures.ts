"use client";

import type { KeyboardEvent, PointerEvent, RefObject } from "react";
import { MAX_DRAG_ROTATION, TAP_SLOP, THROW_DISTANCE, THROW_VELOCITY } from "@/components/meetups/region-deck/constants";
import type { Body, Drag } from "@/components/meetups/region-deck/types";
import { releaseVelocity } from "@/components/meetups/region-deck/utils";

/**
 * Dragging, throwing and tapping the top card, and the arrow keys. Plain
 * handlers over the deck's refs: nothing here causes a render.
 */
export function useDeckGestures({
  orderRef,
  bodies,
  drag,
  progress,
  suppressClick,
  focusTop,
  kick,
  throwTop,
  cycle,
}: {
  orderRef: RefObject<number[]>;
  bodies: RefObject<Body[]>;
  drag: RefObject<Drag | null>;
  progress: RefObject<number>;
  suppressClick: RefObject<boolean>;
  focusTop: RefObject<boolean>;
  kick: () => void;
  throwTop: (vx: number, vy: number, fx: number, fy: number) => boolean;
  cycle: (direction: 1 | -1) => void;
}) {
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

  return { onPointerDown, onPointerMove, onPointerUp, onKeyDown };
}

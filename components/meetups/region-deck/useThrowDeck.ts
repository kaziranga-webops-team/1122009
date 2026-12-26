"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { TOP_Z } from "@/components/meetups/region-deck/constants";
import type { Body, Drag, Pose } from "@/components/meetups/region-deck/types";
import {
  cardState,
  clearance,
  isSettled,
  lerpPose,
  makeBody,
  poseTransform,
  slotPose,
  stepBody,
} from "@/components/meetups/region-deck/utils";

/**
 * The pile's physics: one spring body per card, stepped on
 * requestAnimationFrame and written straight to the card's style. The loop
 * sleeps whenever every card has settled.
 */
export function useThrowDeck(meetups: unknown[], reduceMotion: boolean | null) {
  const count = meetups.length;
  const [order, setOrder] = useState(() => meetups.map((_, i) => i));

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
      // Said at once, not at the next frame: a ticket at the bottom of the pile only shows in flight.
      if (node) node.dataset.state = cardState(body.phase);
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
    if (node) node.dataset.state = cardState(body.phase);
    body.dx = ux;
    body.dy = uy;
    body.out = { x: ux * distance, y: uy * distance, r: -16, s: 1 };
    body.vx = ux * 1100;
    body.vy = uy * 1100;
    body.z = 0;
    body.apexZ = TOP_Z - 1;
    commitOrder([index, ...current.slice(0, -1)]);
  }, [commitOrder]);

  // Keyboard focus follows whichever card is now on top.
  useEffect(() => {
    if (!focusTop.current) return;
    focusTop.current = false;
    const top = order[0];
    if (top !== undefined) nodes.current[top]?.focus({ preventScroll: true });
  }, [order]);

  return { order, orderRef, bodies, nodes, drag, progress, suppressClick, focusTop, kick, throwTop, bringBack };
}

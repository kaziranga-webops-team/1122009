'use client';

/**
 * The swipe-to-dismiss gesture for <SwipeStack>. No animation library:
 * pointer events + rAF, written straight to the element (no re-render per
 * pointer move). Owns the per-card swipe offsets, running frames and exit
 * timers; the stack keeps the list itself.
 */

import {
  type Dispatch,
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
  type SetStateAction,
  useRef,
} from 'react';
import { EASE_OUT, prefersReducedMotion } from '../shared';
import { AXIS_LOCK, EXIT_MS, FLIGHT_ACCEL, FLIGHT_MIN_SPEED, SPRING_DAMPING, SPRING_STIFFNESS } from './constants';
import type { Drag, SwipeStackItem } from './types';
import { dismissDirection, opacityFor, releaseVelocity } from './utils';

interface SwipeGestureOptions<T extends SwipeStackItem> {
  /** Cards still in the layout (not leaving), front first. */
  laidOut: T[];
  leaving: Set<string>;
  expanded: boolean;
  listRef: RefObject<HTMLOListElement | null>;
  lastY: RefObject<Map<string, number>>;
  setItems: Dispatch<SetStateAction<T[]>>;
  setLeaving: Dispatch<SetStateAction<Set<string>>>;
  setDragging: Dispatch<SetStateAction<boolean>>;
  onDismiss?: (id: string) => void;
  onItemClick?: (item: T) => void;
}

export function useSwipeGestures<T extends SwipeStackItem>({
  laidOut,
  leaving,
  expanded,
  listRef,
  lastY,
  setItems,
  setLeaving,
  setDragging,
  onDismiss,
  onItemClick,
}: SwipeGestureOptions<T>) {
  const swipeRefs = useRef(new Map<string, HTMLDivElement>());
  const drag = useRef<Drag | null>(null);
  const suppressClick = useRef(false);
  const timers = useRef<number[]>([]);
  const swipeX = useRef(new Map<string, number>());
  const frames = useRef(new Map<string, number>());
  const dismissed = useRef(new Set<string>());
  const gone = useRef(new Set<string>());
  const silent = useRef(new Set<string>());
  const stopListening = useRef<(() => void) | null>(null);
  const latest = useRef({ onDismiss });
  latest.current = { onDismiss };

  /* ── Frame helpers ── */
  const stopFrame = (id: string) => {
    const f = frames.current.get(id);
    if (f !== undefined) {
      cancelAnimationFrame(f);
      frames.current.delete(id);
    }
  };

  const paint = (id: string, x: number) => {
    swipeX.current.set(id, x);
    const node = swipeRefs.current.get(id);
    if (node) {
      node.style.transition = 'none';
      node.style.transform = x === 0 ? '' : `translateX(${x}px) rotate(${(x / 40).toFixed(2)}deg)`;
      node.style.opacity = x === 0 ? '' : `${opacityFor(x)}`;
    }
  };

  const run = (id: string, step: (dt: number) => boolean, onDone?: () => void) => {
    stopFrame(id);
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      if (step(dt)) {
        frames.current.delete(id);
        onDone?.();
        return;
      }
      frames.current.set(id, requestAnimationFrame(tick));
    };
    frames.current.set(id, requestAnimationFrame(tick));
  };

  const snapBack = (id: string, velocity: number) => {
    let x = swipeX.current.get(id) ?? 0;
    let v = velocity * 1000;
    if (prefersReducedMotion()) {
      paint(id, 0);
      return;
    }
    run(id, (dt) => {
      const force = -SPRING_STIFFNESS * x - SPRING_DAMPING * v;
      v += force * dt;
      x += v * dt;
      if (Math.abs(x) < 0.5 && Math.abs(v) < 10) {
        paint(id, 0);
        return true;
      }
      paint(id, x);
      return false;
    });
  };

  const finishDismiss = (id: string) => {
    gone.current.add(id);
    setItems((prev) => prev.filter((i) => i.id !== id));
    lastY.current.delete(id);
    swipeX.current.delete(id);
    setLeaving((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    const wasSilent = silent.current.delete(id);
    if (!wasSilent) latest.current.onDismiss?.(id);
  };

  const dismiss = (id: string, direction: 1 | -1, velocity = 0, quiet = false) => {
    if (dismissed.current.has(id)) return;
    dismissed.current.add(id);
    if (quiet) silent.current.add(id);
    setLeaving((prev) => new Set(prev).add(id));
    const node = swipeRefs.current.get(id);

    // Keep focus inside the stack when the focused card leaves.
    if (node && typeof document !== 'undefined' && node.contains(document.activeElement)) {
      const at = laidOut.findIndex((i) => i.id === id);
      const next = laidOut[at + 1] ?? laidOut[at - 1];
      const target = next ? swipeRefs.current.get(next.id)?.querySelector('article') : listRef.current;
      (target as HTMLElement | null | undefined)?.focus();
    }

    // Quiet (timed-out) exits and reduced motion just fade where they are.
    if (!node || quiet || prefersReducedMotion()) {
      stopFrame(id);
      if (node) {
        const r = prefersReducedMotion();
        node.style.transition = `opacity ${EXIT_MS}ms ${EASE_OUT}, transform ${EXIT_MS}ms ${EASE_OUT}`;
        node.style.opacity = '0';
        if (!r) node.style.transform = `translateX(${direction * 28}px)`;
      }
      timers.current.push(window.setTimeout(() => finishDismiss(id), EXIT_MS));
      return;
    }

    const distance = node.offsetWidth * 1.1;
    let x = swipeX.current.get(id) ?? 0;
    let speed = Math.max(Math.abs(velocity) * 1000, FLIGHT_MIN_SPEED);
    run(
      id,
      (dt) => {
        speed += FLIGHT_ACCEL * dt;
        x += direction * speed * dt;
        const done = Math.abs(x) >= distance;
        paint(id, done ? direction * distance : x);
        node.style.opacity = `${Math.max(1 - Math.abs(x) / distance, 0)}`;
        return done;
      },
      () => finishDismiss(id)
    );
  };

  /* ── Pointer handling ── */
  const handlePointerDown = (event: PointerEvent<HTMLDivElement>, depth: number, id: string) => {
    if (drag.current || leaving.has(id) || (!expanded && depth > 0)) return;
    suppressClick.current = false;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if ((event.target as HTMLElement).closest('button, a, input, textarea, select')) return;
    stopFrame(id);
    const { pointerId } = event;
    const release = (up: globalThis.PointerEvent) => {
      if (up.pointerId !== pointerId) return;
      stopListening.current?.();
      if (drag.current?.pointerId === pointerId) {
        drag.current = null;
        setDragging(false);
        if (swipeX.current.get(id)) snapBack(id, 0);
      }
    };
    stopListening.current?.();
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    stopListening.current = () => {
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
      stopListening.current = null;
    };
    drag.current = {
      pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: swipeX.current.get(id) ?? 0,
      dx: 0,
      axis: null,
      samples: [],
    };
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>, id: string) => {
    const cur = drag.current;
    if (!cur || cur.pointerId !== event.pointerId) return;
    const dx = event.clientX - cur.startX;
    const dy = event.clientY - cur.startY;
    if (cur.axis === null) {
      if (Math.abs(dx) < AXIS_LOCK && Math.abs(dy) < AXIS_LOCK) return;
      cur.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (cur.axis === 'x') {
        event.currentTarget.setPointerCapture(event.pointerId);
        setDragging(true);
      }
    }
    if (cur.axis !== 'x') return;
    cur.dx = cur.originX + dx;
    cur.samples.push({ t: event.timeStamp, x: cur.dx });
    if (cur.samples.length > 12) cur.samples.shift();
    paint(id, cur.dx);
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>, id: string) => {
    const cur = drag.current;
    if (!cur || cur.pointerId !== event.pointerId) return;
    drag.current = null;
    setDragging(false);
    if (cur.axis !== 'x') {
      if (swipeX.current.get(id)) snapBack(id, 0);
      return;
    }
    suppressClick.current = true;
    const velocity = releaseVelocity(cur.samples);
    const direction = dismissDirection(cur.dx, velocity);
    if (direction === 0) {
      snapBack(id, velocity);
      return;
    }
    dismiss(id, direction, Math.sign(velocity) === direction ? velocity : 0);
  };

  const handleCardKeyDown = (event: KeyboardEvent<HTMLElement>, item: T) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      if (!event.repeat) dismiss(item.id, 1);
    } else if ((event.key === 'Enter' || event.key === ' ') && onItemClick) {
      event.preventDefault();
      onItemClick(item);
    }
  };

  return {
    swipeRefs,
    suppressClick,
    timers,
    frames,
    stopListening,
    dismissed,
    gone,
    dismiss,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handleCardKeyDown,
  };
}

'use client';

/**
 * SwipeStack — the engine behind the toast stack and <NotificationStackCard>.
 * Ported from KokonutUI notification-stack (MIT) and made controlled:
 *
 *  - `items` (newest first) is owned by the parent. New ids slide in at the
 *    front; ids the parent drops fade/slide out on their own ("silent" exit,
 *    no onDismiss call).
 *  - Collapsed, the cards behind the front one peek out by `peek` px (two by
 *    default). Hover or keyboard focus fans them out into a list; a tap on the
 *    front card pins it open on touch screens.
 *  - Swipe or flick a card sideways to dismiss: axis lock 6px, dismiss at
 *    100px or 0.11 px/ms, critically damped spring back, and the thrown card
 *    keeps its release speed. Delete/Backspace dismisses the focused card.
 *  - `anchor="bottom"` grows the stack upward (phones, above the bottom nav);
 *    `anchor="top"` grows downward (desktop, top-right).
 *  - `onActiveChange(true)` while hovered / focused / pinned / dragging, so
 *    the toast provider can pause its auto-dismiss timers.
 *
 * No animation library for the gesture: pointer events + rAF, written
 * straight to the element (no re-render per pointer move).
 */

import React, {
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/core/utils';
import { EASE_OUT, prefersReducedMotion, useReducedMotionFlag } from './shared';

export interface SwipeStackItem {
  id: string;
}

export interface SwipeStackRenderState {
  /** 0 = front card. */
  depth: number;
  /** A card peeking behind the front one: hide its content. */
  muted: boolean;
  expanded: boolean;
  /** Whether controls inside the card should be tabbable. */
  tabbable: boolean;
  /** Throw the card off to the right (button / programmatic dismiss). */
  dismiss: () => void;
}

export interface SwipeStackProps<T extends SwipeStackItem> {
  /** Newest first. */
  items: T[];
  renderItem: (item: T, state: SwipeStackRenderState) => ReactNode;
  /** Accessible label for each card (read by screen readers on focus). */
  getLabel: (item: T) => string;
  /** The user swiped / clicked / keyed a card away. Remove it from `items`. */
  onDismiss?: (id: string) => void;
  /** Click on a card when the stack is expanded (or only one card). */
  onItemClick?: (item: T) => void;
  /** True while hovered, focused, pinned open, or being dragged. */
  onActiveChange?: (active: boolean) => void;
  anchor?: 'top' | 'bottom';
  /** Fan out on hover / focus (default true). */
  expandOnHover?: boolean;
  /** Force the expanded list (e.g. a "Show all" toggle outside). */
  expanded?: boolean;
  peek?: number;
  visibleBehind?: number;
  gap?: number;
  /** aria-label of the <ol>. */
  label?: string;
  className?: string;
  /** Extra classes on every card wrapper (<article>). */
  cardClassName?: string;
}

const FALLBACK_HEIGHT = 76;
const DISMISS_DISTANCE = 100;
const DISMISS_VELOCITY = 0.11;
const AXIS_LOCK = 6;
const SPRING_STIFFNESS = 520;
const SPRING_DAMPING = 2 * Math.sqrt(SPRING_STIFFNESS);
const FLIGHT_MIN_SPEED = 1400;
const FLIGHT_ACCEL = 4200;
const VELOCITY_WINDOW_MS = 80;
const EXIT_MS = 220;

interface Drag {
  pointerId: number;
  startX: number;
  startY: number;
  originX: number;
  dx: number;
  axis: 'x' | 'y' | null;
  samples: { t: number; x: number }[];
}

const opacityFor = (x: number) => Math.max(1 - Math.abs(x) / 240, 0.3);

function releaseVelocity(samples: { t: number; x: number }[]) {
  const last = samples[samples.length - 1];
  if (!last) return 0;
  let first = last;
  for (let i = samples.length - 1; i >= 0; i--) {
    const s = samples[i];
    if (last.t - s.t > VELOCITY_WINDOW_MS) break;
    first = s;
  }
  const dt = last.t - first.t;
  return dt > 0 ? (last.x - first.x) / dt : 0;
}

function dismissDirection(dx: number, velocity: number): 1 | -1 | 0 {
  const flick = Math.abs(velocity) > DISMISS_VELOCITY && Math.sign(velocity) === Math.sign(dx);
  if (Math.abs(dx) < DISMISS_DISTANCE && !flick) return 0;
  return (dx === 0 ? velocity : dx) > 0 ? 1 : -1;
}

export function SwipeStack<T extends SwipeStackItem>({
  items: propItems,
  renderItem,
  getLabel,
  onDismiss,
  onItemClick,
  onActiveChange,
  anchor = 'top',
  expandOnHover = true,
  expanded: expandedProp,
  peek = 10,
  visibleBehind = 2,
  gap = 8,
  label = 'Notifications',
  className,
  cardClassName,
}: SwipeStackProps<T>) {
  const reduce = useReducedMotionFlag();
  const [items, setItems] = useState<T[]>(propItems);
  const [heights, setHeights] = useState<Record<string, number>>({});
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [leaving, setLeaving] = useState<Set<string>>(() => new Set());

  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const swipeRefs = useRef(new Map<string, HTMLDivElement>());
  const liRefs = useRef(new Map<string, (node: HTMLLIElement | null) => void>());
  const observer = useRef<ResizeObserver | null>(null);
  const drag = useRef<Drag | null>(null);
  const suppressClick = useRef(false);
  const timers = useRef<number[]>([]);
  const lastY = useRef(new Map<string, number>());
  const swipeX = useRef(new Map<string, number>());
  const frames = useRef(new Map<string, number>());
  const dismissed = useRef(new Set<string>());
  const gone = useRef(new Set<string>());
  const silent = useRef(new Set<string>());
  const stopListening = useRef<(() => void) | null>(null);
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const latest = useRef({ onDismiss });
  latest.current = { onDismiss };

  /* ── Cleanup ── */
  useEffect(() => {
    const pending = timers.current;
    const running = frames.current;
    return () => {
      pending.forEach((t) => window.clearTimeout(t));
      running.forEach((f) => cancelAnimationFrame(f));
      stopListening.current?.();
      observer.current?.disconnect();
    };
  }, []);

  /* ── Measuring: one ResizeObserver, cards register as they mount ── */
  const measure = useCallback((entries: { id?: string; height: number }[]) => {
    setHeights((prev) => {
      let next = prev;
      for (const { id, height } of entries) {
        if (id && height && prev[id] !== height) {
          if (next === prev) next = { ...prev };
          next[id] = height;
        }
      }
      return next;
    });
  }, []);

  const getObserver = () => {
    if (!observer.current && typeof ResizeObserver !== 'undefined') {
      observer.current = new ResizeObserver((entries) =>
        measure(
          entries.map((e) => ({
            id: (e.target as HTMLElement).dataset.id,
            height: Math.round(e.borderBoxSize?.[0]?.blockSize ?? (e.target as HTMLElement).offsetHeight),
          }))
        )
      );
    }
    return observer.current;
  };

  const liRef = (id: string) => {
    let fn = liRefs.current.get(id);
    if (!fn) {
      let attached: HTMLLIElement | null = null;
      fn = (node: HTMLLIElement | null) => {
        if (node) {
          attached = node;
          measure([{ id, height: node.offsetHeight }]);
          getObserver()?.observe(node);
        } else if (attached) {
          observer.current?.unobserve(attached);
          attached = null;
          liRefs.current.delete(id);
        }
      };
      liRefs.current.set(id, fn);
    }
    return fn;
  };

  /* ── Layout ── */
  const laidOut = items.filter((i) => !leaving.has(i.id));
  const expanded =
    (expandedProp ?? ((expandOnHover && (hovered || focused)) || pinned)) && laidOut.length > 1;
  const heightOf = (id: string) => heights[id] ?? FALLBACK_HEIGHT;
  const frontHeight = laidOut[0] ? heightOf(laidOut[0].id) : 0;
  const stackHeight = expanded
    ? laidOut.reduce((sum, i) => sum + heightOf(i.id), 0) + Math.max(laidOut.length - 1, 0) * gap
    : frontHeight + Math.min(Math.max(laidOut.length - 1, 0), visibleBehind) * peek;
  const offsets: number[] = [];
  {
    let run = 0;
    for (const i of laidOut) {
      offsets.push(run);
      run += heightOf(i.id) + gap;
    }
  }

  const active = hovered || focused || pinned || dragging;
  useEffect(() => {
    onActiveChange?.(active);
  }, [active, onActiveChange]);

  // A lone card can't be "pinned open".
  useEffect(() => {
    if (laidOut.length <= 1 && pinned) setPinned(false);
  }, [laidOut.length, pinned]);

  // Tapping outside closes a pinned stack.
  useEffect(() => {
    if (!pinned) return;
    const onDown = (e: globalThis.PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setPinned(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [pinned]);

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

  /* ── Sync with the parent's list ── */
  useEffect(() => {
    const incoming = propItems.filter((i) => !gone.current.has(i.id));
    const ids = new Set(incoming.map((i) => i.id));
    const removed = itemsRef.current.filter((i) => !ids.has(i.id));
    setItems([...incoming, ...removed]);
    for (const r of removed) {
      if (!dismissed.current.has(r.id)) dismiss(r.id, 1, 0, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propItems]);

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

  const bottom = anchor === 'bottom';

  return (
    <div
      ref={rootRef}
      className={cn('w-full', className)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setFocused(false);
      }}
      onFocus={() => setFocused(true)}
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') setHovered(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse') setHovered(false);
      }}
    >
      <ol
        aria-label={label}
        ref={listRef}
        tabIndex={-1}
        className="relative outline-none"
        style={{ height: stackHeight }}
      >
        {items.map((item) => {
          const index = laidOut.findIndex((c) => c.id === item.id);
          const isLeaving = index === -1;
          const depth = Math.max(index, 0);
          const hiddenBehind = !(expanded || depth <= visibleBehind);
          const scale = expanded || isLeaving ? 1 : 1 - depth * 0.05;
          const restingY = expanded ? offsets[depth] : frontHeight + depth * peek - heightOf(item.id) * scale;
          const y = isLeaving ? lastY.current.get(item.id) ?? 0 : restingY;
          if (!isLeaving) lastY.current.set(item.id, restingY);
          const muted = !expanded && depth > 0;
          const clickable = (!expanded && depth === 0 && laidOut.length > 1) || !!onItemClick;

          return (
            <li
              key={item.id}
              data-id={item.id}
              ref={liRef(item.id)}
              className={cn(
                'absolute inset-x-0 transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-opacity',
                bottom ? 'bottom-0 origin-bottom' : 'top-0 origin-top'
              )}
              style={{
                transform: `translateY(${bottom ? -y : y}px) scale(${scale})`,
                opacity: hiddenBehind ? 0 : 1,
                zIndex: items.length - depth + (isLeaving ? items.length : 0),
                pointerEvents: hiddenBehind ? 'none' : undefined,
              }}
            >
              <div
                className="touch-pan-y"
                onLostPointerCapture={(e) => {
                  if (e.target === e.currentTarget) handlePointerUp(e, item.id);
                }}
                onPointerCancel={(e) => handlePointerUp(e, item.id)}
                onPointerDown={(e) => handlePointerDown(e, depth, item.id)}
                onPointerMove={(e) => handlePointerMove(e, item.id)}
                onPointerUp={(e) => handlePointerUp(e, item.id)}
                ref={(node) => {
                  if (node) swipeRefs.current.set(item.id, node);
                  else swipeRefs.current.delete(item.id);
                }}
              >
                <motion.div
                  initial={reduce ? false : { opacity: 0, y: bottom ? 18 : -18, scale: 0.94, rotate: bottom ? 1.5 : -1.5 }}
                  animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                >
                  <article
                    aria-label={getLabel(item)}
                    tabIndex={hiddenBehind ? -1 : 0}
                    className={cn(
                      'group/card relative select-none outline-none',
                      'focus-visible:ring-2 focus-visible:ring-[rgb(var(--brand))] focus-visible:ring-offset-2 focus-visible:ring-offset-[rgb(var(--surface))]',
                      clickable && 'cursor-pointer',
                      cardClassName
                    )}
                    onClick={() => {
                      if (suppressClick.current) {
                        suppressClick.current = false;
                        return;
                      }
                      if (!expanded && laidOut.length > 1 && expandedProp === undefined) {
                        setPinned(true);
                        return;
                      }
                      onItemClick?.(item);
                    }}
                    onKeyDown={(e) => handleCardKeyDown(e, item)}
                  >
                    {renderItem(item, {
                      depth,
                      muted,
                      expanded,
                      tabbable: !hiddenBehind,
                      dismiss: () => dismiss(item.id, 1),
                    })}
                  </article>
                </motion.div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export default SwipeStack;

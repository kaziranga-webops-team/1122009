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

import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/core/utils';
import { useReducedMotionFlag } from '../shared';
import { FALLBACK_HEIGHT } from './constants';
import type { SwipeStackItem, SwipeStackProps } from './types';
import { useCardHeights } from './useCardHeights';
import { useSwipeGestures } from './useSwipeGestures';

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
  const { heights, liRef, observer } = useCardHeights();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [leaving, setLeaving] = useState<Set<string>>(() => new Set());

  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const lastY = useRef(new Map<string, number>());
  const itemsRef = useRef(items);
  itemsRef.current = items;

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

  const {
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
  } = useSwipeGestures({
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
  });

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
    // The refs come from the hooks above and never change identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

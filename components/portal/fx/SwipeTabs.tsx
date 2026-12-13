'use client';

/**
 * <SwipeTabs> — tabs on a hand-painted signboard (after KokonutUI smooth-tab,
 * MIT). A painted red "brush stroke" slides under the active tab; labels are
 * Akasha capitals; badges are tiny postage stamps. Arrow keys / Home / End
 * move between tabs (roving tabindex). On touch, swipe the board or the panel
 * sideways to go to the next / previous tab.
 *
 * Pass `panels` (or `renderPanel`) to let it render the content too, sliding
 * in from the side you swiped towards; leave both out to use it as a plain
 * tab bar.
 */

import React, { useId, useRef, type ReactNode } from 'react';
import { AnimatePresence, motion, type PanInfo } from 'framer-motion';
import { cn } from '@/lib/core/utils';
import { SIGN, STAMP_MASK, useReducedMotionFlag } from './shared';
import { svgUrl } from '@/components/portal/fx/ornament/utils';

export interface SwipeTabItem {
  id: string;
  label: ReactNode;
  icon?: ReactNode;
  badge?: number | string;
  disabled?: boolean;
}

export interface SwipeTabsProps {
  items: SwipeTabItem[];
  value: string;
  onChange: (id: string) => void;
  /** Content per tab id. */
  panels?: Record<string, ReactNode>;
  renderPanel?: (id: string) => ReactNode;
  /** aria-label of the tab list. */
  label?: string;
  /** Stretch tabs to fill the board. */
  fill?: boolean;
  className?: string;
  panelClassName?: string;
}

/** Uneven painted-stroke edges for the sliding indicator. */
const BRUSH = svgUrl(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 40' preserveAspectRatio='none'><path d='M3 6c10-3 22 1 34-1s25-3 38-1 17 1 22 0c2 4 1 9 2 14s-1 10 0 15c-9 2-20 0-32 2s-24 1-36 0-19 2-29 0C1 30 3 25 2 19S1 10 3 6z' fill='#000'/></svg>`
);

const SWIPE_DISTANCE = 56;
const SWIPE_VELOCITY = 380;

export function SwipeTabs({
  items,
  value,
  onChange,
  panels,
  renderPanel,
  label = 'Sections',
  fill = false,
  className,
  panelClassName,
}: SwipeTabsProps) {
  const reduce = useReducedMotionFlag();
  const uid = useId();
  const tabRefs = useRef(new Map<string, HTMLButtonElement>());
  const enabled = items.filter((i) => !i.disabled);
  const index = items.findIndex((i) => i.id === value);
  // Slide direction, derived from the last index we rendered.
  const prevIndex = useRef(index);
  const dirRef = useRef(0);
  if (prevIndex.current !== index) {
    dirRef.current = index > prevIndex.current ? 1 : -1;
    prevIndex.current = index;
  }
  const direction = dirRef.current;

  const go = (id: string, focus = false) => {
    if (id === value) return;
    onChange(id);
    if (focus) tabRefs.current.get(id)?.focus();
  };

  const step = (delta: number, focus = false) => {
    const at = enabled.findIndex((i) => i.id === value);
    const next = enabled[at + delta];
    if (next) go(next.id, focus);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const at = enabled.findIndex((i) => i.id === value);
    let target: SwipeTabItem | undefined;
    if (e.key === 'ArrowRight') target = enabled[(at + 1) % enabled.length];
    else if (e.key === 'ArrowLeft') target = enabled[(at - 1 + enabled.length) % enabled.length];
    else if (e.key === 'Home') target = enabled[0];
    else if (e.key === 'End') target = enabled[enabled.length - 1];
    if (target) {
      e.preventDefault();
      go(target.id, true);
    }
  };

  const onSwipe = (_: unknown, info: PanInfo) => {
    if (Math.abs(info.offset.x) < Math.abs(info.offset.y)) return;
    if (info.offset.x < -SWIPE_DISTANCE || info.velocity.x < -SWIPE_VELOCITY) step(1);
    else if (info.offset.x > SWIPE_DISTANCE || info.velocity.x > SWIPE_VELOCITY) step(-1);
  };

  const content = panels ? panels[value] : renderPanel?.(value);
  const hasPanels = !!panels || !!renderPanel;

  return (
    <div className={cn('w-full', className)}>
      {/* the signboard */}
      <motion.div
        onPanEnd={onSwipe}
        className="relative rounded-[8px] border-2 border-[rgb(var(--ink)/0.85)] bg-surface-raised p-1.5"
        style={{ touchAction: 'pan-y' }}
      >
        {/* painted pinstripe inside the board edge */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-[3px] rounded-[5px] border border-dashed border-[var(--kz-brass,#9c5d14)] opacity-50"
        />
        <div
          role="tablist"
          aria-label={label}
          onKeyDown={onKeyDown}
          className={cn('relative flex gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden', fill && 'justify-stretch')}
        >
          {items.map((item) => {
            const selected = item.id === value;
            return (
              <button
                key={item.id}
                ref={(n) => {
                  if (n) tabRefs.current.set(item.id, n);
                  else tabRefs.current.delete(item.id);
                }}
                type="button"
                role="tab"
                id={`${uid}-tab-${item.id}`}
                aria-selected={selected}
                aria-controls={hasPanels ? `${uid}-panel` : undefined}
                tabIndex={selected ? 0 : -1}
                disabled={item.disabled}
                onClick={() => go(item.id)}
                className={cn(
                  SIGN,
                  'relative flex min-h-11 shrink-0 items-center justify-center gap-2 px-4 text-[0.74rem] outline-none transition-colors duration-150',
                  'focus-visible:ring-2 focus-visible:ring-[rgb(var(--brand))] focus-visible:ring-offset-1 rounded-[4px]',
                  fill && 'flex-1',
                  selected ? 'text-white' : 'text-ink-muted hover:text-ink',
                  item.disabled && 'cursor-not-allowed opacity-40'
                )}
              >
                {selected && (
                  <motion.span
                    layoutId={`${uid}-brush`}
                    aria-hidden="true"
                    className="absolute inset-0"
                    style={{
                      background: 'var(--kz-red, #c8102e)',
                      maskImage: BRUSH,
                      WebkitMaskImage: BRUSH,
                      maskSize: '100% 100%',
                      WebkitMaskSize: '100% 100%',
                    }}
                    transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 520, damping: 38 }}
                  />
                )}
                {item.icon && <span className="relative shrink-0">{item.icon}</span>}
                <span className="relative whitespace-nowrap">{item.label}</span>
                {item.badge !== undefined && item.badge !== 0 && (
                  <span
                    className="relative grid h-[18px] min-w-[18px] place-items-center px-1 text-[0.6rem] tabular-nums leading-none"
                    style={{
                      background: selected ? 'var(--kz-marigold, #f6b51e)' : 'var(--kz-red, #c8102e)',
                      color: selected ? 'var(--kz-ink, #1c130c)' : '#fff',
                      mask: STAMP_MASK,
                      WebkitMask: STAMP_MASK,
                    }}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </motion.div>

      {hasPanels && (
        <motion.div
          id={`${uid}-panel`}
          role="tabpanel"
          aria-labelledby={`${uid}-tab-${value}`}
          onPanEnd={onSwipe}
          style={{ touchAction: 'pan-y' }}
          className={cn('relative mt-4 overflow-hidden', panelClassName)}
        >
          <AnimatePresence mode="popLayout" initial={false} custom={direction}>
            <motion.div
              key={value}
              custom={direction}
              initial={reduce ? { opacity: 0 } : { opacity: 0, x: direction * 36 }}
              animate={{ opacity: 1, x: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, x: direction * -36 }}
              transition={{ duration: reduce ? 0.12 : 0.24, ease: [0.23, 1, 0.32, 1] }}
            >
              {content}
            </motion.div>
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  );
}

export default SwipeTabs;

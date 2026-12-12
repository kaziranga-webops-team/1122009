'use client';

/**
 * <BellButton> — the temple-bell notification button (after KokonutUI
 * bell-button, MIT). The bell rings once whenever `count` goes up (not on
 * first render, not when it goes down). The unread count sits on a red lac
 * seal, like the wax on a sealed letter, and pops when it changes.
 *
 * Pair it with <NotificationStackPopover>: pass the same ref as `anchorRef`.
 *
 *   const bellRef = useRef<HTMLButtonElement>(null);
 *   <div className="relative">
 *     <BellButton ref={bellRef} count={unread} active={open} onClick={() => setOpen(o => !o)} />
 *     <NotificationStackPopover anchorRef={bellRef} open={open} onClose={() => setOpen(false)} ... />
 *   </div>
 */

import React, { forwardRef, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell } from '@/components/icons/animated/bell';
import { cn } from '@/lib/core/utils';
import { SIGN, useReducedMotionFlag } from './shared';

export interface BellButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  count?: number;
  /** The popover is open. */
  active?: boolean;
  label?: string;
  /** Icon size in px. */
  size?: number;
}

/** Lac-seal blob behind the count. */
const SEAL_PATH =
  'M12 1.5c1.6 0 2.4 1.3 3.8 1.6s2.9-.3 3.9.8.5 2.6 1.1 3.9 1.9 2.1 1.9 3.7-1.3 2.4-1.7 3.8.2 2.9-.9 3.9-2.6.5-3.9 1.1-2.1 1.9-3.7 1.9-2.4-1.3-3.8-1.7-2.9.2-3.9-.9-.5-2.6-1.1-3.9S.9 13.6.9 12s1.3-2.4 1.7-3.8-.2-2.9.9-3.9 2.6-.5 3.9-1.1S10.4 1.5 12 1.5z';

export const BellButton = forwardRef<HTMLButtonElement, BellButtonProps>(function BellButton(
  { count = 0, active, label = 'Notifications', size = 20, className, ...rest },
  ref
) {
  const reduce = useReducedMotionFlag();
  const prev = useRef<number | null>(null);
  const [ring, setRing] = useState(false);

  useEffect(() => {
    if (prev.current !== null && count > prev.current && !reduce) {
      setRing(true);
      const id = window.setTimeout(() => setRing(false), 1100);
      prev.current = count;
      return () => window.clearTimeout(id);
    }
    prev.current = count;
    return undefined;
  }, [count, reduce]);

  const shown = count > 99 ? '99+' : String(count);

  return (
    <button
      ref={ref}
      type="button"
      aria-label={`${label}${count ? `, ${count} unread` : ''}`}
      aria-haspopup="dialog"
      aria-expanded={active}
      className={cn(
        'relative grid h-10 w-10 place-items-center rounded-full text-ink transition-colors hover:bg-surface-sunken',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--brand))]',
        active && 'bg-surface-sunken',
        className
      )}
      {...rest}
    >
      <span className={cn(count > 0 && 'text-[var(--kz-brass,#9c5d14)] dark:text-[var(--kz-marigold,#f6b51e)]')}>
        <Bell size={size} animate={ring} animateOnHover aria-hidden />
      </span>
      <AnimatePresence>
        {count > 0 && (
          <motion.span
            key="seal"
            aria-hidden="true"
            className="absolute -right-0.5 -top-0.5 grid h-[22px] min-w-[22px] place-items-center"
            initial={reduce ? false : { scale: 0, rotate: -30 }}
            animate={{ scale: 1, rotate: 0 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 600, damping: 20 }}
          >
            <svg viewBox="0 0 24 24" className="absolute inset-0 h-full w-full">
              <path d={SEAL_PATH} fill="var(--kz-red,#c8102e)" />
              <circle cx="12" cy="12" r="7.2" fill="none" stroke="rgb(255 255 255 / 0.35)" strokeWidth="0.8" />
            </svg>
            <motion.span
              key={shown}
              className={cn(SIGN, 'relative px-1 text-[0.6rem] leading-none tracking-normal text-white tabular-nums')}
              initial={reduce ? false : { scale: 1.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.2 }}
            >
              {shown}
            </motion.span>
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
});

export default BellButton;

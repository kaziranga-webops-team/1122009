'use client';

/**
 * <PullCordThemeToggle> — a brass bell-pull hanging from the top bar, ending
 * in a silk tassel and a clay diya (after KokonutUI pull-cord, MIT).
 *
 * Pull it down and let go (or click / Enter / Space) to switch theme. In dark
 * mode the diya is lit. The cord stretches with a little resistance, springs
 * back and swings. Uses exactly the same theme mechanism as
 * components/portal/layout/ThemeToggle.tsx: the `dark` class on <html>,
 * persisted under THEME_STORAGE_KEY, with a view transition when available.
 *
 * Load lazily where used (next/dynamic, ssr:false): it is decoration on top of
 * a plain toggle, and the server can't know the theme anyway.
 */

import React, { useEffect, useState } from 'react';
import { animate, motion, useMotionValue, useTransform } from 'framer-motion';
import { cn } from '@/lib/core/utils';
import { THEME_STORAGE_KEY, resolveDarkTheme } from '@/lib/core/theme';
import { haptic, useReducedMotionFlag } from './shared';
import { Diya } from '@/components/portal/fx/ornament/Diya';
import { Tassel } from '@/components/portal/fx/ornament/Tassel';

const PULL_TO_TOGGLE = 26;
const MAX_PULL = 44;

function applyTheme(next: boolean, setIsDark: (v: boolean) => void) {
  const run = () => {
    setIsDark(next);
    document.documentElement.classList.toggle('dark', next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next ? 'dark' : 'light');
    } catch {
      /* storage blocked */
    }
  };
  const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (typeof doc.startViewTransition === 'function' && !reduceMotion) {
    doc.startViewTransition(run);
  } else {
    document.documentElement.classList.add('theme-transitioning');
    run();
    window.setTimeout(() => document.documentElement.classList.remove('theme-transitioning'), 350);
  }
}

export interface PullCordThemeToggleProps {
  /** Resting cord length in px (from the top edge to the tassel). */
  cordLength?: number;
  className?: string;
}

export function PullCordThemeToggle({ cordLength = 34, className }: PullCordThemeToggleProps) {
  const reduce = useReducedMotionFlag();
  const [isDark, setIsDark] = useState(false);
  const [mounted, setMounted] = useState(false);
  const y = useMotionValue(0);
  const swing = useMotionValue(0);
  const cordScale = useTransform(y, (v) => (cordLength + v) / cordLength);

  useEffect(() => {
    setMounted(true);
    const initial = resolveDarkTheme();
    setIsDark(initial);
    document.documentElement.classList.toggle('dark', initial);
    const root = document.documentElement;
    const observer = new MutationObserver(() => setIsDark(root.classList.contains('dark')));
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  const toggle = () => {
    haptic(12);
    applyTheme(!isDark, setIsDark);
    if (!reduce) {
      animate(swing, [0, 9, -6, 3.5, -1.5, 0], { duration: 1.1, ease: 'easeOut' });
    }
  };

  const tug = () => {
    if (reduce) {
      toggle();
      return;
    }
    animate(y, [0, PULL_TO_TOGGLE, 0], { duration: 0.45, times: [0, 0.35, 1], ease: 'easeOut' });
    window.setTimeout(toggle, 150);
  };

  const label = isDark ? 'Switch to light mode' : 'Switch to dark mode';

  if (!mounted) {
    return <span aria-hidden="true" className={cn('inline-block h-11 w-11', className)} />;
  }

  return (
    <motion.div
      className={cn('relative inline-flex w-11 flex-col items-center', className)}
      style={{ rotate: swing, transformOrigin: '50% 0%' }}
    >
      {/* the brass cord, scaled (transform only) as it stretches */}
      <motion.span
        aria-hidden="true"
        className="block w-[3px] rounded-full"
        style={{
          height: cordLength,
          scaleY: cordScale,
          transformOrigin: '50% 0%',
          backgroundImage:
            'repeating-linear-gradient(180deg, var(--kz-brass-light,#e3a936) 0 3px, var(--kz-brass,#9c5d14) 3px 5px)',
        }}
      />
      <motion.button
        type="button"
        aria-label={label}
        aria-pressed={isDark}
        title={label}
        onClick={(e) => {
          // a drag that ended here is handled by onDragEnd
          if ((e.nativeEvent as PointerEvent).detail === 0 || Math.abs(y.get()) < 2) tug();
        }}
        drag={reduce ? false : 'y'}
        dragConstraints={{ top: 0, bottom: MAX_PULL }}
        dragElastic={0.12}
        dragSnapToOrigin
        dragTransition={{ bounceStiffness: 520, bounceDamping: 18 }}
        onDragEnd={(_, info) => {
          if (info.offset.y >= PULL_TO_TOGGLE) toggle();
        }}
        style={{ y }}
        whileTap={reduce ? undefined : { scale: 0.96 }}
        className="-mt-px flex touch-none cursor-grab flex-col items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--brand))] focus-visible:ring-offset-2 focus-visible:ring-offset-[rgb(var(--surface))] active:cursor-grabbing"
      >
        <Tassel size={14} />
        <span className="-mt-1">
          <Diya lit={isDark} size={28} />
        </span>
      </motion.button>
    </motion.div>
  );
}

export default PullCordThemeToggle;

'use client';

import { useEffect } from 'react';
import { useLenis } from 'lenis/react';

/*
 * One way to hold the page still while something sits over it (a panel, a
 * sheet, a dialog, a full-screen ticket), so only that thing scrolls and
 * only one scrollbar is ever on screen.
 *
 * Why <html>: the page scrolls on the root element here (smooth scrolling
 * drives it), so hiding <body>'s overflow left the page's own scrollbar
 * showing beside the panel's. Locking the root removes it.
 *
 * Why the padding: taking the scrollbar away widens the page by its width
 * (measured as innerWidth − clientWidth, 0 on phones, where scrollbars float
 * over the page), which would nudge everything sideways. The root's stable
 * gutter is switched off for the lock and the same width is added back as
 * padding, so the page behind does not move by a pixel and a panel pinned
 * to the right edge reaches the window's true edge.
 *
 * Locks count, so two things open at once (a sheet over a dialog) unlock
 * only when the last one closes.
 */

let locks = 0;
let saved: { overflow: string; gutter: string; padding: string } | null = null;

export function lockScroll(): () => void {
  const html = document.documentElement;
  if (locks++ === 0) {
    const gap = Math.max(0, window.innerWidth - html.clientWidth);
    saved = { overflow: html.style.overflow, gutter: html.style.scrollbarGutter, padding: document.body.style.paddingRight };
    html.style.scrollbarGutter = 'auto';
    html.style.overflow = 'hidden';
    if (gap) document.body.style.paddingRight = `${gap}px`;
  }
  let done = false;
  return () => {
    if (done) return;
    done = true;
    if (--locks === 0 && saved) {
      html.style.overflow = saved.overflow;
      html.style.scrollbarGutter = saved.gutter;
      document.body.style.paddingRight = saved.padding;
      saved = null;
    }
  };
}

/**
 * Holds the page still while `active`, and pauses smooth scrolling so the
 * wheel moves what is on top. Give the scrolling box on top
 * `data-lenis-prevent` so the wheel scrolls it natively.
 */
export function useScrollLock(active: boolean) {
  const lenis = useLenis();
  useEffect(() => {
    if (!active) return;
    // Lock first: stopping smooth scrolling hides the scrollbar too, and its
    // width must be measured while it is still there.
    const unlock = lockScroll();
    lenis?.stop();
    return () => {
      unlock();
      lenis?.start();
    };
  }, [active, lenis]);
}

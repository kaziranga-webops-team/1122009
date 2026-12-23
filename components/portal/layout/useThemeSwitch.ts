'use client';

import { useEffect, useState } from 'react';
import { THEME_STORAGE_KEY, resolveDarkTheme } from '@/lib/core/theme';

/** Light or dark, and the way to change it. `ready` is false until the browser has said which. */
export function useThemeSwitch() {
  const [isDark, setIsDark] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(true);
    const initialDark = resolveDarkTheme();
    setIsDark(initialDark);
    document.documentElement.classList.toggle('dark', initialDark);

    // Search flips the theme too; follow the class so every switch on the
    // page always shows the right mode.
    const root = document.documentElement;
    const observer = new MutationObserver(() => setIsDark(root.classList.contains('dark')));
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  const toggle = () => {
    const next = !isDark;
    const applyTheme = () => {
      setIsDark(next);
      document.documentElement.classList.toggle('dark', next);
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next ? 'dark' : 'light');
      } catch {
        // Storage can be blocked; the theme still changes for this visit.
      }
    };

    const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (typeof doc.startViewTransition === 'function' && !reduceMotion) {
      doc.startViewTransition(applyTheme);
    } else {
      document.documentElement.classList.add('theme-transitioning');
      applyTheme();
      window.setTimeout(() => document.documentElement.classList.remove('theme-transitioning'), 350);
    }
  };

  return { isDark, ready, toggle };
}

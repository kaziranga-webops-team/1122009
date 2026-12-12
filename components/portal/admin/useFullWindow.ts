'use client';

import { useEffect } from 'react';

/**
 * Makes the website editor's sheet fill the window like a spreadsheet. It only
 * puts `ed-full-sheet` on <html>; app/styles/portal/shell.css does the rest: the portal
 * frame becomes exactly the window's height, every box from #main down to the
 * sheet stretches to fill it, and the page itself stops scrolling, so the sheet
 * reaches the bottom edge and its rows scroll inside it.
 */
export function useFullWindow(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return;
    const root = document.documentElement;
    root.classList.add('ed-full-sheet');
    window.scrollTo(0, 0);
    return () => root.classList.remove('ed-full-sheet');
  }, [enabled]);
}

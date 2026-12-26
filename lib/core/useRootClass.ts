"use client";

import { useLayoutEffect } from "react";

/**
 * Puts a class on <html> while a component is on screen, for styles that reach
 * outside it. Use this rather than `:root:has(.thing)`: a :has() on the root
 * makes the browser recheck it at every change anywhere on the page.
 */
export function useRootClass(name: string) {
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.add(name);
    return () => root.classList.remove(name);
  }, [name]);
}

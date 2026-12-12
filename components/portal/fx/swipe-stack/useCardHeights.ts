'use client';

import { useCallback, useRef, useState } from 'react';

/** Card heights for <SwipeStack>, kept in state so the stack can lay itself out. */
export function useCardHeights() {
  const [heights, setHeights] = useState<Record<string, number>>({});
  const liRefs = useRef(new Map<string, (node: HTMLLIElement | null) => void>());
  const observer = useRef<ResizeObserver | null>(null);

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

  return { heights, liRef, observer };
}

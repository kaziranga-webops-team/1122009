'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type React from 'react';

/**
 * How the wide sheet moves: it brings the row being edited into view, and
 * slides sideways past its frozen first and last columns.
 */
export function useSheetScroll(sheet: React.RefObject<HTMLDivElement | null>, wide: boolean, editKey: string | null) {
  // In the sheet, the cursor goes straight to the row being edited. The sheet
  // stays where it was sideways; it only scrolls up or down to show the row.
  useEffect(() => {
    if (!wide || !editKey) return;
    requestAnimationFrame(() => {
      const box = sheet.current;
      const tr = box?.querySelector<HTMLElement>('tr[data-editing]');
      if (!box || !tr) return;
      const head = box.querySelector('thead')?.getBoundingClientRect().height ?? 0;
      const r = tr.getBoundingClientRect();
      const c = box.getBoundingClientRect();
      if (r.top < c.top + head) box.scrollTop -= c.top + head - r.top;
      else if (r.bottom > c.bottom) box.scrollTop += r.bottom - c.bottom;
      tr.querySelector<HTMLElement>(':is(input:not([type=checkbox]):not([type=file]), select, textarea):not(:disabled)')?.focus({
        preventScroll: true,
      });
    });
  }, [wide, editKey, sheet]);

  // ─── Sliding the sheet sideways ───
  // Arrow buttons on its edges, a thick scrollbar, and click-and-drag on any
  // row that is not being edited, like moving a map.
  const [edges, setEdges] = useState({ left: false, right: false, frozenL: 0, frozenR: 0 });
  const measure = useCallback(() => {
    const box = sheet.current;
    if (!box) return;
    const ths = box.querySelectorAll('thead th');
    const frozenL = (ths[0] as HTMLElement | undefined)?.offsetWidth ?? 0;
    const frozenR = (ths[ths.length - 1] as HTMLElement | undefined)?.offsetWidth ?? 0;
    const left = box.scrollLeft > 4;
    const right = box.scrollLeft + box.clientWidth < box.scrollWidth - 4;
    setEdges((e) =>
      e.left === left && e.right === right && e.frozenL === frozenL && e.frozenR === frozenR ? e : { left, right, frozenL, frozenR }
    );
  }, [sheet]);
  useEffect(() => {
    const box = sheet.current;
    if (!box) return;
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    const table = box.querySelector('table');
    if (table) ro.observe(table);
    return () => ro.disconnect();
  });

  /** Tabbing to a cell never leaves it hidden under a frozen column. */
  function keepInView(target: EventTarget) {
    const box = sheet.current;
    const td = (target as HTMLElement).closest?.('td');
    if (!box || !td || td.classList.contains('sticky')) return;
    const r = td.getBoundingClientRect();
    const c = box.getBoundingClientRect();
    const minLeft = c.left + edges.frozenL;
    const maxRight = c.right - edges.frozenR;
    if (r.left < minLeft) box.scrollLeft -= minLeft - r.left + 8;
    else if (r.right > maxRight) box.scrollLeft += r.right - maxRight + 8;
  }

  function slide(direction: 1 | -1) {
    const box = sheet.current;
    if (!box) return;
    const view = box.clientWidth - edges.frozenL - edges.frozenR;
    box.scrollBy({ left: direction * Math.max(view * 0.8, 200), behavior: 'smooth' });
  }

  const drag = useRef<{ x: number; y: number; left: number; top: number; moved: boolean } | null>(null);
  const [dragging, setDragging] = useState(false);
  // A button or field in a frozen column, once focused, makes the browser
  // scroll to where that cell would be if it were not frozen (the far end of
  // the row). For a moment after a press there, the sheet keeps its place.
  const hold = useRef<{ left: number; until: number } | null>(null);
  function onSheetScroll() {
    const box = sheet.current;
    const h = hold.current;
    if (box && h && performance.now() < h.until && Math.abs(box.scrollLeft - h.left) > 1) box.scrollLeft = h.left;
    measure();
  }
  function onSheetPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    const target = e.target as HTMLElement;
    if (target.closest('td.sticky, th.sticky')) hold.current = { left: e.currentTarget.scrollLeft, until: performance.now() + 500 };
    if (e.button !== 0 || e.pointerType !== 'mouse') return;
    if (target.closest('input, select, textarea, button, a, label, tr[data-editing], thead')) return;
    const box = e.currentTarget;
    drag.current = { x: e.clientX, y: e.clientY, left: box.scrollLeft, top: box.scrollTop, moved: false };
  }
  function onSheetPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
      d.moved = true;
      setDragging(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    e.currentTarget.scrollLeft = d.left - dx;
    e.currentTarget.scrollTop = d.top - dy;
  }
  function onSheetPointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (drag.current?.moved && e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    drag.current = null;
    setDragging(false);
  }

  return { edges, dragging, keepInView, slide, onSheetScroll, onSheetPointerDown, onSheetPointerMove, onSheetPointerUp };
}

export type SheetScroll = ReturnType<typeof useSheetScroll>;

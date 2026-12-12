'use client';

import React from 'react';
import { Reorder, useDragControls } from 'framer-motion';
import { GripVertical } from 'lucide-react';
import { cn } from '@/lib/core/utils';
import type { ContentRow } from '@/lib/portal/contentClient';

/**
 * One row of a list that can be put in order by hand: dragged by its grip,
 * or moved a place at a time with the arrow keys while the grip has focus.
 * Only the grip starts a drag, so text in the row can still be selected and
 * its buttons still pressed.
 */
export function DragRow({
  row,
  as,
  enabled,
  label,
  onDragEnd,
  onMove,
  className,
  children,
}: {
  row: ContentRow;
  as: 'tr' | 'li';
  enabled: boolean;
  /** What the row is called, for the grip's accessible name. */
  label: string;
  onDragEnd: (id: string) => void;
  onMove: (id: string, by: -1 | 1) => void;
  className?: string;
  children: (grip: React.ReactNode) => React.ReactNode;
}) {
  const controls = useDragControls();

  const grip = enabled ? (
    <button
      type="button"
      aria-label={`Move ${label}. Use the arrow keys to move it up or down.`}
      title="Drag to change where it shows on the website"
      onPointerDown={(e) => {
        e.preventDefault();
        controls.start(e);
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
          e.preventDefault();
          onMove(row.id, e.key === 'ArrowUp' ? -1 : 1);
        }
      }}
      className="ed-grip -my-1 -ml-1 grid h-9 w-7 shrink-0 cursor-grab touch-none place-items-center rounded-md text-ink-faint
        hover:bg-surface-sunken hover:text-ink active:cursor-grabbing"
    >
      <GripVertical className="h-4 w-4" aria-hidden />
    </button>
  ) : null;

  if (!enabled) {
    const Tag = as;
    return <Tag className={className}>{children(null)}</Tag>;
  }

  return (
    <Reorder.Item
      as={as}
      value={row}
      dragListener={false}
      dragControls={controls}
      onDragEnd={() => onDragEnd(row.id)}
      // While held, the row lifts off the sheet; nothing else moves but the rows it passes.
      whileDrag={{ scale: 1.01, boxShadow: 'var(--elev-3)', zIndex: 50 }}
      transition={{ type: 'spring', stiffness: 600, damping: 40 }}
      className={cn('relative', className)}
      style={{ position: 'relative' }}
    >
      {children(grip)}
    </Reorder.Item>
  );
}

/**
 * The sort_order changes that put `movedId` where it now sits in `list`.
 * Usually one row: the moved one, set halfway between its new neighbours.
 * When there is no whole number between them (or the list still has ties
 * from before ordering was used), the list is renumbered in steps of ten
 * and only the rows whose number changed are returned.
 */
export function orderPatches(list: ContentRow[], movedId: string): { id: string; sort_order: number }[] {
  const at = list.findIndex((r) => r.id === movedId);
  if (at < 0) return [];
  const num = (r: ContentRow | undefined) => (r ? Number(r.sort_order) || 0 : null);
  const prev = num(list[at - 1]);
  const next = num(list[at + 1]);
  const current = num(list[at]) ?? 0;

  const lo = prev ?? (next !== null ? next - 20 : 0);
  const hi = next ?? (prev !== null ? prev + 20 : 20);
  const mid = Math.floor((lo + hi) / 2);
  const fits = mid >= 0 && mid <= 100000 && (prev === null || mid > prev) && (next === null || mid < next);
  if (fits) return mid === current ? [] : [{ id: movedId, sort_order: mid }];

  return list
    .map((r, i) => ({ id: r.id, sort_order: (i + 1) * 10, was: num(r) }))
    .filter((p) => p.sort_order !== p.was)
    .map(({ id, sort_order }) => ({ id, sort_order }));
}

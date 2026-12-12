'use client';

import { useState } from 'react';
import type React from 'react';
import { useToast } from '@/components/portal/ui/Toast';
import type { ContentResource } from '@/lib/portal/permissions';
import { updateContent, type ContentRow } from '@/lib/portal/contentClient';
import { orderPatches } from './DragRow';
import type { SortKey } from './types';

interface ArrangeOptions {
  resource: ContentResource;
  hasOrder: boolean;
  sort: SortKey;
  isEditing: boolean;
  visible: ContentRow[];
  rows: ContentRow[];
  setRows: React.Dispatch<React.SetStateAction<ContentRow[]>>;
  headline: string;
}

// ─── Arranging by hand ───
// While a row is held, the list follows the pointer here; on release the
// new place is saved and the list goes back to being read from `rows`.
export function useArrange({ resource, hasOrder, sort, isEditing, visible, rows, setRows, headline }: ArrangeOptions) {
  const toast = useToast();
  const canArrange = hasOrder && sort === 'site' && !isEditing;
  const [held, setHeld] = useState<ContentRow[] | null>(null);
  const listed = held ?? visible;
  const [orderNote, setOrderNote] = useState('');

  async function saveOrder(list: ContentRow[], movedId: string) {
    const patches = orderPatches(list, movedId);
    setHeld(null);
    if (!patches.length) return;
    const before = rows;
    const changed = new Map(patches.map((p) => [p.id, p.sort_order]));
    setRows((rs) => rs.map((r) => (changed.has(r.id) ? { ...r, sort_order: changed.get(r.id) } : r)));
    const name = String(list.find((r) => r.id === movedId)?.[headline] ?? 'Row');
    const place = list.findIndex((r) => r.id === movedId) + 1;
    setOrderNote(`Saving… ${name} is now number ${place} of ${list.length}.`);
    try {
      await Promise.all(patches.map((p) => updateContent(resource, p.id, { sort_order: p.sort_order })));
      setOrderNote(`Saved. ${name} is now number ${place} on the website.`);
    } catch (e) {
      setRows(before);
      setOrderNote('');
      toast.error('Could not save the new order', (e as Error).message);
    }
  }

  function moveBy(id: string, by: -1 | 1) {
    const at = visible.findIndex((r) => r.id === id);
    const to = at + by;
    if (at < 0 || to < 0 || to >= visible.length) return;
    const list = [...visible];
    [list[at], list[to]] = [list[to], list[at]];
    void saveOrder(list, id);
    // Keep focus on the grip as the row moves.
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-row="${CSS.escape(id)}"] .ed-grip`)?.focus());
  }

  /** What a row does when its grip is let go: the held order is saved. */
  const onDragEnd = (id: string) => held && void saveOrder(held, id);

  return { canArrange, held, setHeld, listed, orderNote, moveBy, onDragEnd };
}

export type Arrange = ReturnType<typeof useArrange>;

'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type React from 'react';
import type { ContentResource } from '@/lib/portal/permissions';
import type { FieldConfig } from '@/lib/portal/contentFields';
import type { ContentRow } from '@/lib/portal/contentClient';
import { DATE_FIELD } from './constants';
import type { SortKey } from './types';
import { tenureOfRow } from './utils';

interface ListViewOptions {
  resource: ContentResource;
  fields: FieldConfig[];
  rows: ContentRow[];
  headline: string;
  hasOrder: boolean;
  isCouncil: boolean;
  showAll: boolean;
  year: string;
  /** Any row being edited is left when the list changes to another table. */
  setEditing: React.Dispatch<React.SetStateAction<ContentRow | 'new' | null>>;
}

/** Which rows are shown, and in what order: the sort and filter dropdowns. */
export function useListView({ resource, fields, rows, headline, hasOrder, isCouncil, showAll, year, setEditing }: ListViewOptions) {
  // Sorting and filters. A list the website shows in a set order opens in
  // that order, ready to drag; the rest open newest first. Events open newest
  // first too: the newest is what gets worked on, and “Website order” is one choice away.
  const defaultSort: SortKey = hasOrder && resource !== 'events' ? 'site' : 'newest';
  const [sort, setSort] = useState<SortKey>(defaultSort);
  const [filters, setFilters] = useState<Record<string, string>>({});
  useEffect(() => {
    setFilters({});
    setSort(defaultSort);
    setEditing(null);
  }, [resource, defaultSort, setEditing]);

  // A list with a real date sorts by it, and entries without one go last.
  // Other lists sort by when each entry was added.
  const dateOf = useCallback(
    (row: ContentRow): number | null => {
      const field = DATE_FIELD[resource];
      const t = Date.parse(String((field ? row[field] : row.created_at) || ''));
      return Number.isFinite(t) ? t : null;
    },
    [resource]
  );
  const byDate = useCallback(
    (a: ContentRow, b: ContentRow, newestFirst: boolean) => {
      const x = dateOf(a);
      const y = dateOf(b);
      if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1;
      return newestFirst ? y - x : x - y;
    },
    [dateOf]
  );

  // One dropdown per list field that actually has more than one value here.
  const filterFields = useMemo(
    () =>
      fields
        .filter((f) => f.type === 'select' && !(isCouncil && f.name === 'tenure'))
        .map((f) => ({
          f,
          values: Array.from(new Set(rows.map((r) => String(r[f.name] ?? '').trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b)),
        }))
        .filter((x) => x.values.length > 1),
    [fields, rows, isCouncil]
  );

  const visible = useMemo(() => {
    let list = isCouncil && !showAll ? rows.filter((r) => tenureOfRow(r) === year) : rows;
    for (const [name, value] of Object.entries(filters)) {
      if (value) list = list.filter((r) => String(r[name] ?? '').trim() === value);
    }
    const title = (r: ContentRow) => String(r[headline] ?? '').toLowerCase();
    const order = (r: ContentRow) => Number(r.sort_order ?? 0);
    const sorted = [...list];
    if (sort === 'newest') sorted.sort((a, b) => byDate(a, b, true));
    else if (sort === 'oldest') sorted.sort((a, b) => byDate(a, b, false));
    else if (sort === 'az') sorted.sort((a, b) => title(a).localeCompare(title(b)));
    // Ties (rows saved before ordering was used) keep the order they were added in.
    else sorted.sort((a, b) => order(a) - order(b) || byDate(a, b, false));
    return sorted;
  }, [isCouncil, showAll, rows, year, filters, sort, byDate, headline]);
  const filtering = Object.values(filters).some(Boolean);

  return { sort, setSort, filters, setFilters, filterFields, visible, filtering };
}

export type ListView = ReturnType<typeof useListView>;

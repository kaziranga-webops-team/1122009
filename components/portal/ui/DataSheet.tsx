'use client';

import { useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/core/utils';
import { useSheetScroll } from '@/components/portal/admin/content-manager/useSheetScroll';

export interface SheetColumn<T> {
  id: string;
  label: string;
  /** Starting width in px (drag the heading's edge to change it). */
  width?: number;
  /** The cell's plain value: shown, sorted on and offered in full on hover. */
  value: (row: T) => string | number | null | undefined;
  /** What to sort by when it differs from what is shown (a date's ISO time). */
  sortValue?: (row: T) => string | number | null | undefined;
  /** Optional richer cell (a badge, a link, a control). */
  render?: (row: T) => ReactNode;
  /** Set false for columns that make no sense to sort (a control). */
  sortable?: boolean;
  /** Numbers and dates line up on the right. */
  align?: 'left' | 'right';
}

/**
 * A list as a spreadsheet, the same sheet as the website editor's: it fills
 * the window on laptops (put `data-sheet-manager` on the page and call
 * useFullWindow), the header row and the first column stay put, it slides
 * sideways with the arrows on its edges or by dragging, and thin lines rule
 * every cell. Click a heading to sort (again to reverse), drag a heading's
 * right edge to widen it, hover a cut-off cell to read it whole, click a row
 * to open it.
 */
export function DataSheet<T>({
  columns,
  rows,
  rowKey,
  onRowClick,
  rowLabel,
  empty,
  caption,
  inline = false,
}: {
  columns: SheetColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  /** Read out for a row's open action, e.g. "Priya Sundaram's registration". */
  rowLabel?: (row: T) => string;
  empty?: ReactNode;
  caption: string;
  /** Inside a page with other content: as tall as its rows, up to 70% of the screen. */
  inline?: boolean;
}) {
  const sheet = useRef<HTMLDivElement>(null);
  const scroll = useSheetScroll(sheet, true, null);
  const { edges, dragging, slide, onSheetScroll, onSheetPointerDown, onSheetPointerMove, onSheetPointerUp } = scroll;
  const [sort, setSort] = useState<{ id: string; dir: 1 | -1 } | null>(null);
  const [widths, setWidths] = useState<Record<string, number>>({});

  const sorted = useMemo(() => {
    if (!sort) return rows;
    const col = columns.find((c) => c.id === sort.id);
    if (!col) return rows;
    const key = (r: T) => {
      const v = (col.sortValue ?? col.value)(r);
      return v === null || v === undefined || v === '' ? null : v;
    };
    // Blanks always go last, whichever way the column is sorted.
    return [...rows].sort((a, b) => {
      const x = key(a);
      const y = key(b);
      if (x === null && y === null) return 0;
      if (x === null) return 1;
      if (y === null) return -1;
      const c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'en', { numeric: true, sensitivity: 'base' });
      return c * sort.dir;
    });
  }, [rows, columns, sort]);

  const widthOf = (c: SheetColumn<T>) => widths[c.id] ?? c.width ?? 160;

  // Drag a heading's right edge to widen or narrow its column (60px at least).
  const startResize = (c: SheetColumn<T>, e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const x0 = e.clientX;
    const w0 = widthOf(c);
    const move = (ev: PointerEvent) => setWidths((w) => ({ ...w, [c.id]: Math.max(60, Math.round(w0 + ev.clientX - x0)) }));
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  const toggleSort = (c: SheetColumn<T>) => {
    if (c.sortable === false) return;
    setSort((s) => (s?.id === c.id ? (s.dir === 1 ? { id: c.id, dir: -1 } : null) : { id: c.id, dir: 1 }));
  };

  if (rows.length === 0 && empty) return <>{empty}</>;

  return (
    <div
      className={cn(
        'relative overflow-hidden border-hairline bg-surface-raised',
        inline ? 'rounded-[12px] border' : '-mx-8 flex min-h-0 flex-1 flex-col border-t'
      )}
    >
      {edges.left && (
        <button
          type="button"
          onClick={() => slide(-1)}
          aria-label="Show the columns to the left"
          title="Show the columns to the left"
          style={{ left: edges.frozenL + 10 }}
          className="ed-sheet-arrow absolute top-1/2 z-40 -translate-y-1/2"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
      )}
      {edges.right && (
        <button
          type="button"
          onClick={() => slide(1)}
          aria-label="Show more columns"
          title="Show more columns"
          style={{ right: 10 }}
          className="ed-sheet-arrow absolute top-1/2 z-40 -translate-y-1/2"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      )}
      <div
        ref={sheet}
        data-lenis-prevent
        onScroll={onSheetScroll}
        onPointerDown={onSheetPointerDown}
        onPointerMove={onSheetPointerMove}
        onPointerUp={onSheetPointerUp}
        onPointerCancel={onSheetPointerUp}
        className={cn('ed-sheet-scroll overflow-auto', inline ? 'max-h-[70vh]' : 'min-h-0 flex-1', dragging && 'is-dragging')}
      >
        <table className="ed-sheet w-max min-w-full border-separate border-spacing-0 text-left">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              {columns.map((c, i) => {
                const w = widthOf(c);
                const sortedHere = sort?.id === c.id;
                return (
                  <th
                    key={c.id}
                    scope="col"
                    aria-sort={sortedHere ? (sort!.dir === 1 ? 'ascending' : 'descending') : undefined}
                    style={{ minWidth: w, width: w, maxWidth: w }}
                    className={cn(
                      'group/th sticky top-0 z-20 whitespace-nowrap border-b border-r border-hairline bg-surface-sunken p-0 text-[0.75rem] font-semibold text-ink-muted',
                      i === 0 && 'left-0 z-30 shadow-[1px_0_0_rgb(var(--hairline))]'
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => toggleSort(c)}
                      disabled={c.sortable === false}
                      title={c.sortable === false ? c.label : `Sort by ${c.label}`}
                      className={cn(
                        'flex w-full items-center gap-1 px-3 py-2 text-left hover:text-ink disabled:cursor-default disabled:hover:text-ink-muted',
                        c.align === 'right' && 'justify-end',
                        sortedHere && 'text-ink'
                      )}
                    >
                      <span className="truncate">{c.label}</span>
                      {sortedHere && (sort!.dir === 1 ? <ArrowUp className="h-3.5 w-3.5 shrink-0" aria-hidden /> : <ArrowDown className="h-3.5 w-3.5 shrink-0" aria-hidden />)}
                    </button>
                    {/* drag to resize */}
                    <span
                      role="separator"
                      aria-orientation="vertical"
                      aria-label={`Resize ${c.label}`}
                      onPointerDown={(e) => startResize(c, e)}
                      className="absolute right-0 top-0 z-10 h-full w-2 cursor-col-resize hover:bg-brand/30"
                    />
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {sorted.map((row) => (
              <tr
                key={rowKey(row)}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn(onRowClick && 'cursor-pointer')}
              >
                {columns.map((c, i) => {
                  const v = c.value(row);
                  const text = v === null || v === undefined || v === '' ? '' : String(v);
                  const w = widthOf(c);
                  return (
                    <td
                      key={c.id}
                      title={text.length > 18 ? text : undefined}
                      style={{ minWidth: w, width: w, maxWidth: w }}
                      className={cn(
                        'truncate border-b border-r border-hairline px-3 py-2 align-middle text-[0.875rem] text-ink',
                        c.align === 'right' && 'text-right nums',
                        i === 0 && 'sticky left-0 z-10 font-semibold shadow-[1px_0_0_rgb(var(--hairline))]'
                      )}
                    >
                      {i === 0 && onRowClick ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onRowClick(row);
                          }}
                          aria-label={rowLabel ? `Open ${rowLabel(row)}` : undefined}
                          className="block w-full truncate text-left hover:text-brand hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                        >
                          {c.render ? c.render(row) : text || '—'}
                        </button>
                      ) : c.render ? (
                        c.render(row)
                      ) : text ? (
                        text
                      ) : (
                        <span className="text-ink-faint">—</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** The sheet as a CSV file: the columns and rows given, in that order (what is on screen). */
export function sheetToCsv<T>(columns: SheetColumn<T>[], rows: T[]): string {
  const cell = (v: unknown) => {
    let t = v === null || v === undefined ? '' : String(v);
    // A cell starting with = + - @ would run as a formula in a spreadsheet.
    if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`;
    return `"${t.replace(/"/g, '""')}"`;
  };
  return [columns.map((c) => cell(c.label)).join(','), ...rows.map((r) => columns.map((c) => cell(c.value(r))).join(','))].join('\n');
}

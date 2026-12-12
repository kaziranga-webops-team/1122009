'use client';

import type React from 'react';
import { Reorder } from 'framer-motion';
import { ChevronLeft, ChevronRight, Lock, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/portal/ui/Button';
import { cn } from '@/lib/core/utils';
import type { FieldConfig } from '@/lib/portal/contentFields';
import type { ContentRow } from '@/lib/portal/contentClient';
import { CellValue } from './CellValue';
import { DragRow } from './DragRow';
import { EditRow } from './EditRow';
import type { Arrange } from './useArrange';
import type { TenureFor } from './useCouncilYears';
import type { RowEditor } from './useRowEditor';
import type { SheetScroll } from './useSheetScroll';
import { columnWidth } from './utils';

/**
 * Wide screens: the sheet, filling the window like a spreadsheet (useFullWindow),
 * out to the column's edges (the column has lg:px-8).
 */
export function Sheet({
  sheet,
  scroll,
  editor,
  arrange,
  sheetFields,
  headline,
  badgeColumns,
  isCouncil,
  tenureFor,
  mayEdit,
  mayDelete,
  onOpenForm,
}: {
  sheet: React.RefObject<HTMLDivElement | null>;
  scroll: SheetScroll;
  editor: RowEditor;
  arrange: Arrange;
  sheetFields: FieldConfig[];
  headline: string;
  badgeColumns: Set<string>;
  isCouncil: boolean;
  tenureFor: TenureFor;
  mayEdit: (row: ContentRow) => boolean;
  mayDelete: (row: ContentRow) => boolean;
  onOpenForm: () => void;
}) {
  const { edges, dragging, slide, onSheetScroll, onSheetPointerDown, onSheetPointerMove, onSheetPointerUp } = scroll;
  const { editing, openEdit, setDeleting } = editor;
  const { canArrange, listed, setHeld, moveBy, onDragEnd } = arrange;
  const editRow = (key: string) => (
    <EditRow key={key} editor={editor} sheetFields={sheetFields} tenureFor={tenureFor} keepInView={scroll.keepInView} onOpenForm={onOpenForm} />
  );

  return (
    <div className="relative -mx-8 flex min-h-0 flex-1 flex-col overflow-hidden border-t border-hairline bg-surface-raised">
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
          style={{ right: edges.frozenR + 10 }}
          className="ed-sheet-arrow absolute top-1/2 z-40 -translate-y-1/2"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      )}
      <div
        ref={sheet}
        onScroll={onSheetScroll}
        onPointerDown={onSheetPointerDown}
        onPointerMove={onSheetPointerMove}
        onPointerUp={onSheetPointerUp}
        onPointerCancel={onSheetPointerUp}
        className={cn('ed-sheet-scroll min-h-0 flex-1 overflow-auto', dragging && 'is-dragging')}
      >
        <table className="ed-sheet w-max min-w-full border-separate border-spacing-0 text-left">
          <thead>
            <tr>
              {sheetFields.map((f, i) => (
                <th
                  key={f.name}
                  scope="col"
                  title={f.hint}
                  style={{ minWidth: columnWidth(f, i === 0), width: columnWidth(f, i === 0) }}
                  className={cn(
                    'sticky top-0 z-20 whitespace-nowrap border-b border-r border-hairline bg-surface-sunken px-3 py-2 text-[0.75rem] font-semibold text-ink-muted',
                    i === 0 && 'left-0 z-30 shadow-[1px_0_0_rgb(var(--hairline))]'
                  )}
                >
                  {isCouncil && f.name === 'tenure' ? 'Council year' : f.label}
                </th>
              ))}
              <th className="sticky right-0 top-0 z-30 w-px border-b border-hairline bg-surface-sunken px-3 py-2 shadow-[-1px_0_0_rgb(var(--hairline))]">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <Reorder.Group as="tbody" axis="y" values={listed} onReorder={setHeld}>
            {editing === 'new' && editRow('new')}
            {listed.map((row) => {
              if (editing !== 'new' && editing?.id === row.id) return editRow(`edit-${row.id}`);
              const editable = mayEdit(row);
              const removable = mayDelete(row);
              return (
                <DragRow
                  key={row.id}
                  as="tr"
                  row={row}
                  enabled={canArrange && editable}
                  label={String(row[headline] ?? 'this row')}
                  onDragEnd={onDragEnd}
                  onMove={moveBy}
                >
                  {(grip) => (
                    <>
                      {sheetFields.map((f, i) => (
                        <td
                          key={f.name}
                          data-row={i === 0 ? row.id : undefined}
                          onDoubleClick={editable ? () => openEdit(row) : undefined}
                          className={cn(
                            'max-w-0 border-b border-r border-hairline px-3 py-2 align-middle',
                            i === 0 && 'sticky left-0 z-10 shadow-[1px_0_0_rgb(var(--hairline))]'
                          )}
                        >
                          {i === 0 && grip ? (
                            <span className="flex items-center gap-1.5">
                              {grip}
                              <span className="min-w-0 flex-1">
                                <CellValue field={f} row={row} isCouncil={isCouncil} badgeColumns={badgeColumns} headline={headline} />
                              </span>
                            </span>
                          ) : (
                            <CellValue field={f} row={row} isCouncil={isCouncil} badgeColumns={badgeColumns} headline={headline} />
                          )}
                        </td>
                      ))}
                      <td className="sticky right-0 z-10 border-b border-hairline px-2 py-1.5 shadow-[-1px_0_0_rgb(var(--hairline))]">
                        <div className="flex items-center justify-end gap-0.5">
                          {editable ? (
                            <Button variant="ghost" size="icon" aria-label="Edit this row" title="Edit this row" onClick={() => openEdit(row)}>
                              <Pencil className="h-4 w-4" />
                            </Button>
                          ) : (
                            <span className="grid h-10 w-10 place-items-center text-ink-faint" title="You can only edit your own entry">
                              <Lock className="h-4 w-4" />
                            </span>
                          )}
                          {removable && (
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label="Delete"
                              title="Delete"
                              onClick={() => setDeleting(row)}
                              className="text-signal-danger hover:bg-signal-danger/10"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </>
                  )}
                </DragRow>
              );
            })}
          </Reorder.Group>
        </table>
      </div>
    </div>
  );
}

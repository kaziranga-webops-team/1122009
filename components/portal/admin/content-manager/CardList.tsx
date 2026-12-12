'use client';

import { Reorder } from 'framer-motion';
import { Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/portal/ui/Button';
import { cn } from '@/lib/core/utils';
import type { ResourceConfig } from '@/lib/portal/contentFields';
import type { ContentRow } from '@/lib/portal/contentClient';
import { DragRow } from './DragRow';
import type { Arrange } from './useArrange';
import { showDate } from './utils';

/** Phones and tablets: one card per entry; editing opens the form. */
export function CardList({
  columns,
  headline,
  arrange: { canArrange, listed, setHeld, moveBy, onDragEnd },
  mayEdit,
  mayDelete,
  onEdit,
  onDelete,
}: {
  columns: ResourceConfig['columns'];
  headline: string;
  arrange: Arrange;
  mayEdit: (row: ContentRow) => boolean;
  mayDelete: (row: ContentRow) => boolean;
  onEdit: (row: ContentRow) => void;
  onDelete: (row: ContentRow) => void;
}) {
  return (
    // Arranging needs one column, so the order reads top to bottom.
    <Reorder.Group as="ul" axis="y" values={listed} onReorder={setHeld} className={cn('grid gap-2', !canArrange && 'sm:grid-cols-2')}>
      {listed.map((row) => {
        const editable = mayEdit(row);
        const removable = mayDelete(row);
        const details = columns
          .slice(1)
          .map((c) => (c.name === 'starts_at' || c.name === 'held_at') && row[c.name] ? showDate(row[c.name]) : row[c.name])
          .filter((v) => typeof v === 'string' && v && !/^https?:\/\//.test(v))
          .join(' · ');
        const pic = columns[0].type === 'image' ? String(row[headline] || '') : '';
        return (
          <DragRow
            key={row.id}
            as="li"
            row={row}
            enabled={canArrange && editable}
            label={String(row[headline] ?? 'this entry')}
            onDragEnd={onDragEnd}
            onMove={moveBy}
            className="flex gap-3 rounded-xl border border-hairline bg-surface-raised p-3.5"
          >
            {(grip) => (
              <>
                {grip && <span data-row={row.id} className="self-center">{grip}</span>}
                {pic && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={pic} alt="" className="h-14 w-14 shrink-0 rounded-lg object-cover" />
                )}
                <div className="min-w-0 flex-1">
                  {!pic && <p className="font-semibold text-ink">{String(row[headline] || '—')}</p>}
                  {details && <p className={cn('text-[0.875rem] text-ink-muted line-clamp-2', !pic && 'mt-0.5')}>{details}</p>}
                  {(editable || removable) && (
                    <div className="mt-2.5 flex gap-2">
                      {editable && (
                        <Button variant="secondary" size="sm" onClick={() => onEdit(row)} leftIcon={<Pencil className="h-4 w-4" />}>
                          Edit
                        </Button>
                      )}
                      {removable && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onDelete(row)}
                          leftIcon={<Trash2 className="h-4 w-4" />}
                          className="text-signal-danger hover:bg-signal-danger/10"
                        >
                          Delete
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </>
            )}
          </DragRow>
        );
      })}
    </Reorder.Group>
  );
}

'use client';

import { Check, Maximize2, X } from 'lucide-react';
import { Button } from '@/components/portal/ui/Button';
import { FieldControl } from '@/components/portal/admin/FieldControl';
import { youtubeFallbackCover } from '@/components/portal/admin/YouTubePreview';
import { cn } from '@/lib/core/utils';
import type { FieldConfig } from '@/lib/portal/contentFields';
import type { RowEditor } from './useRowEditor';
import type { TenureFor } from './useCouncilYears';

/** The row being edited, as inputs in the same columns. */
export function EditRow({
  editor: { editing, form, set, fieldErrors, saving, save, cancel },
  sheetFields,
  tenureFor,
  keepInView,
  onOpenForm,
}: {
  editor: RowEditor;
  sheetFields: FieldConfig[];
  tenureFor: TenureFor;
  keepInView: (target: EventTarget) => void;
  onOpenForm: () => void;
}) {
  const isNew = editing === 'new';
  return (
    <tr
      data-editing=""
      onFocus={(e) => keepInView(e.target)}
      onKeyDown={(e) => {
        const el = e.target as HTMLInputElement;
        if (e.key === 'Escape') {
          e.preventDefault();
          cancel(true);
        } else if (e.key === 'Enter' && el.tagName === 'INPUT' && el.type !== 'checkbox' && el.type !== 'file') {
          e.preventDefault();
          void save();
        }
      }}
    >
      {sheetFields.map((f, i) => {
        const error = fieldErrors[f.name]?.[0];
        return (
          <td
            key={f.name}
            className={cn(
              'border-b border-r border-hairline px-2 py-2 align-top',
              i === 0 && 'sticky left-0 z-10 shadow-[1px_0_0_rgb(var(--hairline))]'
            )}
          >
            <FieldControl
              field={f}
              id={`cell-${f.name}`}
              compact
              value={form[f.name]}
              onChange={set(f.name)}
              disabled={Boolean(f.lockedAfterCreate && !isNew)}
              invalid={Boolean(error)}
              tenure={tenureFor(f)}
              fallbackCover={f.name === 'image_url' ? youtubeFallbackCover(form.youtube_url) : null}
            />
            {error && <p className="mt-1 text-[0.75rem] leading-snug text-signal-danger">{error}</p>}
          </td>
        );
      })}
      <td className="sticky right-0 z-10 border-b border-hairline px-2 py-2 align-top shadow-[-1px_0_0_rgb(var(--hairline))]">
        <div className="flex items-center justify-end gap-1">
          <Button size="sm" onClick={() => void save()} isLoading={saving} leftIcon={<Check className="h-4 w-4" />}>
            {isNew ? 'Add' : 'Save'}
          </Button>
          <Button variant="ghost" size="icon" aria-label="Open as a form" title="Open as a form" onClick={onOpenForm} disabled={saving}>
            <Maximize2 className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" aria-label="Cancel" title="Cancel (Esc)" onClick={() => cancel()} disabled={saving}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </td>
    </tr>
  );
}

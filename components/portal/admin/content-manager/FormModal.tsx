'use client';

import { Button } from '@/components/portal/ui/Button';
import { Modal } from '@/components/portal/ui/Modal';
import { Field } from '@/components/portal/ui/Field';
import { FieldControl } from '@/components/portal/admin/FieldControl';
import { youtubeFallbackCover } from '@/components/portal/admin/YouTubePreview';
import type { FieldConfig } from '@/lib/portal/contentFields';
import type { TenureFor } from './useCouncilYears';
import type { RowEditor } from './useRowEditor';

/**
 * The whole form in a pop-up: how phones and tablets edit, and on a wide
 * screen the "Open as a form" view of the row being edited.
 */
export function FormModal({
  editor: { editing, form, set, fieldErrors, saving, save, cancel },
  isOpen,
  onClose,
  singular,
  formFields,
  isCouncil,
  tenureFor,
}: {
  editor: RowEditor;
  isOpen: boolean;
  onClose: () => void;
  singular: string;
  formFields: FieldConfig[];
  isCouncil: boolean;
  tenureFor: TenureFor;
}) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editing === 'new' ? `Add ${singular}` : `Edit ${singular}`}
      maxWidth="3xl"
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button variant="ghost" onClick={() => cancel()} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={() => void save()} isLoading={saving}>
            {editing === 'new' ? 'Add' : 'Save changes'}
          </Button>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {formFields.map((f) => {
          const error = fieldErrors[f.name]?.[0] ?? null;
          return (
            <Field
              key={f.name}
              label={isCouncil && f.name === 'tenure' ? 'Council year' : f.label}
              hint={f.hint}
              error={error}
              htmlFor={`f-${f.name}`}
              className={f.wide || f.type === 'textarea' || f.type === 'image' ? 'sm:col-span-2' : ''}
            >
              <FieldControl
                field={f}
                id={`f-${f.name}`}
                value={form[f.name]}
                onChange={set(f.name)}
                disabled={Boolean(f.lockedAfterCreate && editing !== 'new')}
                invalid={Boolean(error)}
                tenure={tenureFor(f)}
                fallbackCover={f.name === 'image_url' ? youtubeFallbackCover(form.youtube_url) : null}
              />
            </Field>
          );
        })}
      </div>
    </Modal>
  );
}

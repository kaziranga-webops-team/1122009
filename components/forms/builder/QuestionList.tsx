'use client';

import React, { useMemo, useState } from 'react';
import { Reorder } from 'framer-motion';
import { Undo2 } from 'lucide-react';
import type { FieldType, FormField } from '@/lib/forms/types';
import { isLayout, newField, newId, tidyConditions } from '@/lib/forms/logic';
import { AddQuestion } from './AddQuestion';
import { FieldEditor } from './FieldEditor';
import { FieldRow } from './FieldRow';

/**
 * The form's questions, in order: tap one to edit it where it is, drag it by
 * its handle to move it, add another at the end. A deleted question can be
 * brought back until the next change of the list.
 */
export const QuestionList: React.FC<{
  fields: FormField[];
  onChange: (fields: FormField[]) => void;
  openId: string | null;
  setOpenId: (id: string | null) => void;
}> = ({ fields, onChange, openId, setOpenId }) => {
  const [removed, setRemoved] = useState<{ label: string; before: FormField[] } | null>(null);

  const numbers = useMemo(() => {
    let n = 0;
    return new Map(fields.map((f) => [f.id, isLayout(f.type) ? null : ++n]));
  }, [fields]);

  /** A change to the list itself (not to one question's words). */
  const change = (next: FormField[]) => {
    setRemoved(null);
    onChange(next);
  };
  const add = (type: FieldType) => {
    const f = newField(type);
    change([...fields, f]);
    setOpenId(f.id);
  };
  const nudge = (i: number, dir: -1 | 1) => {
    if (!fields[i + dir]) return;
    const next = [...fields];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    change(tidyConditions(next));
  };
  const remove = (f: FormField) => {
    onChange(tidyConditions(fields.filter((x) => x.id !== f.id)));
    setRemoved({ label: f.label || 'Question', before: fields });
    setOpenId(null);
  };

  return (
    <div className="space-y-2">
      {fields.length === 0 && <p className="rounded-[12px] bg-surface-raised p-5 text-[0.9375rem] text-ink-muted">No questions yet. Add the first one below.</p>}
      <Reorder.Group
        as="ul"
        axis="y"
        values={fields.map((f) => f.id)}
        onReorder={(ids: string[]) => {
          const byId = new Map(fields.map((f) => [f.id, f]));
          change(ids.map((id) => byId.get(id)!).filter(Boolean));
        }}
        className="space-y-2"
      >
        {fields.map((f, i) => (
          <FieldRow key={f.id} field={f} number={numbers.get(f.id) ?? null} open={openId === f.id} onOpen={() => setOpenId(f.id)} onNudge={(dir) => nudge(i, dir)} onDropped={() => onChange(tidyConditions(fields))}>
            <FieldEditor
              field={f}
              earlier={fields.slice(0, i)}
              onChange={(nf) => {
                const next = fields.map((x) => (x.id === f.id ? nf : x));
                onChange(nf.type === f.type ? next : tidyConditions(next));
              }}
              onDuplicate={() => {
                const copy = { ...f, id: newId(), label: f.label ? `${f.label} (copy)` : '' };
                change([...fields.slice(0, i + 1), copy, ...fields.slice(i + 1)]);
                setOpenId(copy.id);
              }}
              onDelete={() => remove(f)}
              onDone={() => setOpenId(null)}
              onMove={(dir) => nudge(i, dir)}
              first={i === 0}
              last={i === fields.length - 1}
            />
          </FieldRow>
        ))}
      </Reorder.Group>

      {removed && (
        <div role="status" className="flex items-center justify-between gap-3 rounded-[12px] border border-hairline bg-surface-raised py-1.5 pl-4 pr-1.5 text-[0.875rem] text-ink">
          <span className="min-w-0 truncate">Deleted "{removed.label}"</span>
          <button
            type="button"
            onClick={() => {
              onChange(removed.before);
              setRemoved(null);
            }}
            className="kz-focus inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[8px] px-3 font-semibold text-brand hover:bg-surface-sunken"
          >
            <Undo2 className="h-4 w-4" aria-hidden /> Bring it back
          </button>
        </div>
      )}
      <AddQuestion onAdd={add} inReach={!openId} />
    </div>
  );
};

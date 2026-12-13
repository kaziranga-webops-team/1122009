'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import type { FieldType } from '@/lib/forms/types';
import { FIELD_TYPES } from '@/lib/forms/logic';
import { FIELD_ICONS } from './fieldIcons';

/**
 * "Add a question": one wide button that opens the kinds of question as a
 * grid, each with a line on when to use it (recognition over recall).
 * Radii: button 12px; panel 12px with 6px inset, so items 6px.
 */
export const AddQuestion: React.FC<{ onAdd: (t: FieldType) => void }> = ({ onAdd }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-[12px] border-2 border-dashed border-hairline-strong text-[0.9375rem] font-semibold text-ink-muted transition-colors hover:border-brand hover:text-brand"
      >
        <Plus className="h-5 w-5" aria-hidden /> Add a question
      </button>
      {open && (
        <div role="menu" className="kz-island absolute inset-x-0 top-full z-30 mt-2 grid gap-0.5 rounded-[12px] p-1.5 sm:grid-cols-2">
          {FIELD_TYPES.map((t) => {
            const Icon = FIELD_ICONS[t.type];
            return (
              <button
                key={t.type}
                type="button"
                role="menuitem"
                onClick={() => {
                  onAdd(t.type);
                  setOpen(false);
                }}
                className="flex items-center gap-3 rounded-[6px] px-2 py-2 text-left transition-colors hover:bg-surface-sunken focus-visible:bg-surface-sunken focus-visible:outline-none"
              >
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[6px] bg-brand/10 text-brand">
                  <Icon className="h-4 w-4" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block text-[0.875rem] font-semibold text-ink">{t.label}</span>
                  <span className="block truncate text-[0.75rem] text-ink-muted">{t.hint}</span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

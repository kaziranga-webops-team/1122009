'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Plus, X } from 'lucide-react';
import type { FieldType } from '@/lib/forms/types';
import { FIELD_TYPES } from '@/lib/forms/logic';
import { cn } from '@/lib/core/utils';
import { FIELD_GROUPS, FIELD_ICONS } from './fieldIcons';

const INFO = new Map(FIELD_TYPES.map((t) => [t.type, t]));

/**
 * "Add a question": one wide button that opens, in place, into the kinds of
 * question in three families, each with a line on when to use it. It is part
 * of the page, not a menu over it, so nothing is cut off on a phone. While no
 * question is being edited (`inReach`) the button stays just above the phone's
 * tab bar, so a long form does not have to be scrolled to its end first.
 */
export const AddQuestion: React.FC<{ onAdd: (t: FieldType) => void; inReach: boolean }> = ({ onAdd, inReach }) => {
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    panel.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    panel.current?.focus({ preventScroll: true });
  }, [open]);

  if (!open)
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={false}
        className={cn(
          'flex h-12 w-full items-center justify-center gap-2 rounded-[12px] border border-hairline-strong bg-surface-raised text-[0.9375rem] font-semibold text-ink transition-colors hover:border-brand hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
          inReach && 'max-md:sticky max-md:bottom-[calc(env(safe-area-inset-bottom)+5.75rem)] max-md:z-10 max-md:shadow-e-2'
        )}
      >
        <Plus className="h-5 w-5" aria-hidden /> Add a question
      </button>
    );

  return (
    <div
      ref={panel}
      tabIndex={-1}
      role="group"
      aria-label="Kinds of question"
      onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
      className="scroll-mb-28 rounded-[12px] border border-hairline-strong bg-surface-raised p-3 focus:outline-none sm:p-4"
    >
      <div className="mb-1 flex items-center justify-between sm:mb-2">
        <p className="text-[0.9375rem] font-semibold text-ink">What do you want to add?</p>
        <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="grid h-10 w-10 place-items-center rounded-[8px] text-ink-muted hover:bg-surface-sunken hover:text-ink">
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>
      <div className="space-y-2.5 sm:space-y-4">
        {FIELD_GROUPS.map((g) => (
          <div key={g.title}>
            <p className="mb-1 text-[0.8125rem] text-ink-muted">{g.title}</p>
            <div className="grid grid-cols-2 gap-1 sm:grid-cols-3">
              {g.types.map((type) => {
                const Icon = FIELD_ICONS[type];
                const info = INFO.get(type)!;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => {
                      onAdd(type);
                      setOpen(false);
                    }}
                    className="flex items-center gap-2.5 rounded-[8px] p-1.5 text-left transition-colors hover:bg-surface-sunken focus-visible:bg-surface-sunken focus-visible:outline-none"
                  >
                    <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-[8px]', g.tint)}>
                      <Icon className="h-4 w-4" aria-hidden />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[0.875rem] font-semibold leading-tight text-ink">{info.label}</span>
                      <span className="hidden text-[0.75rem] leading-snug text-ink-muted sm:block">{info.hint}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

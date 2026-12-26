'use client';

import React, { useState } from 'react';
import { Check, ChevronDown, LayoutList, Rows3 } from 'lucide-react';
import type { FormSettings } from '@/lib/forms/types';
import { FORM_COLOURS, formColour } from '@/lib/forms/colours';
import { cn } from '@/lib/core/utils';

const LAYOUTS = [
  ['page', 'All at once', LayoutList],
  ['steps', 'One at a time', Rows3],
] as const;

/**
 * How the form looks to people filling it in: its colour, and all questions at
 * once or one at a time. On phones it is one line saying the current look,
 * which opens; there the colours have their names under them.
 */
export const FormLook: React.FC<{ settings: FormSettings; onChange: (patch: Partial<FormSettings>) => void }> = ({ settings, onChange }) => {
  const colour = formColour(settings.colour);
  const [open, setOpen] = useState(false);
  const name = FORM_COLOURS.find((c) => c.id === colour)?.name;
  return (
    <div className="max-sm:rounded-[12px] max-sm:border max-sm:border-hairline max-sm:bg-surface-raised">
      <button type="button" aria-expanded={open} aria-controls="form-look" onClick={() => setOpen(!open)} className="kz-focus flex h-12 w-full items-center gap-3 rounded-[12px] px-3 text-left sm:hidden">
        <span data-form-swatch={colour} className="h-7 w-7 shrink-0 rounded-[6px] border border-ink/20 bg-surface" aria-hidden />
        <span className="min-w-0 flex-1 truncate text-[0.9375rem] font-semibold text-ink">
          {name}, {settings.layout === 'steps' ? 'one at a time' : 'all at once'}
        </span>
        <span className="text-[0.8125rem] font-semibold text-ink-muted">{open ? 'Done' : 'Change look'}</span>
        <ChevronDown className={cn('h-4 w-4 shrink-0 text-ink-muted transition-transform', open && 'rotate-180')} aria-hidden />
      </button>
      <div id="form-look" className={cn('flex-wrap items-center justify-between gap-x-6 gap-y-3 sm:flex', open ? 'flex max-sm:p-3 max-sm:pt-1' : 'max-sm:hidden')}>
        <div role="radiogroup" aria-label="Form colour" className="grid w-full grid-cols-4 gap-1.5 sm:flex sm:w-auto sm:items-center">
          {FORM_COLOURS.map((c) => {
            const on = c.id === colour;
            return (
              <button
                key={c.id}
                type="button"
                role="radio"
                aria-checked={on}
                aria-label={c.name}
                title={c.name}
                onClick={() => onChange({ colour: c.id })}
                className={cn('kz-focus rounded-[8px] border-2 p-0.5 transition-colors max-sm:pb-1', on ? 'border-ink' : 'border-transparent hover:border-hairline-strong')}
              >
                <span data-form-swatch={c.id} className="grid h-10 place-items-center rounded-[4px] sm:h-7 sm:w-7 border border-ink/20 bg-surface text-[#1c130c]">
                  {on && <Check className="h-4 w-4" strokeWidth={2.5} aria-hidden />}
                </span>
                <span className="mt-1 block text-[0.75rem] font-medium text-ink sm:hidden" aria-hidden>{c.name}</span>
              </button>
            );
          })}
          <span className="ml-1.5 hidden text-[0.875rem] text-ink-muted sm:block">{name}</span>
        </div>
        <div role="radiogroup" aria-label="How people see the questions" className="inline-flex rounded-[8px] border border-hairline bg-surface-raised p-0.5 max-sm:w-full">
          {LAYOUTS.map(([value, label, Icon]) => {
            const on = settings.layout === value;
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => onChange({ layout: value })}
                className={cn('kz-focus inline-flex h-10 items-center justify-center gap-1.5 rounded-[6px] max-sm:flex-1 sm:h-9 px-3 text-[0.8125rem] font-semibold transition-colors', on ? 'bg-surface-tint text-ink' : 'text-ink-muted hover:text-ink')}
              >
                <Icon className="h-4 w-4" aria-hidden /> {label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

'use client';

import React from 'react';
import { cn } from '@/lib/core/utils';

export interface StatusCount<T extends string> {
  value: T;
  label: string;
  count: number;
  /** The colour of its small square, the status's own everywhere else. */
  dot?: string;
}

/**
 * How many of each status there are, and the way to see only those: one row
 * of counts that are also the filter. Pressing the current one again shows
 * everything.
 */
export function StatusFilter<T extends string>({ label, all, items, value, onChange }: { label: string; all: T; items: StatusCount<T>[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="grid auto-cols-fr grid-flow-col overflow-hidden rounded-[12px] border border-hairline bg-surface-raised">
      {items.map((s) => {
        const on = s.value === value;
        return (
          <button
            key={s.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? all : s.value)}
            className={cn(
              'min-w-0 border-l border-hairline px-2 py-2.5 text-left transition-colors first:border-l-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand sm:px-4 sm:py-3',
              on ? 'bg-surface-tint' : 'hover:bg-surface-sunken'
            )}
          >
            <span className={cn('block font-display text-[1.25rem] font-bold leading-tight nums sm:text-[1.5rem]', s.count ? 'text-ink' : 'text-ink-faint')}>{s.count}</span>
            <span className={cn('flex items-center gap-1.5 text-[0.75rem] sm:text-[0.875rem]', on ? 'font-semibold text-ink' : 'text-ink-muted')}>
              {s.dot && <span className={cn('hidden h-2 w-2 shrink-0 rounded-[2px] sm:block', s.dot)} aria-hidden />}
              <span className="truncate">{s.label}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

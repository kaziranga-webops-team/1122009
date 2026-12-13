'use client';

import React from 'react';
import { Check, Search, X } from 'lucide-react';
import { cn } from '@/lib/core/utils';
import { CATEGORIES, type Category } from '@/lib/portal/forYou';

export type When = 'all' | 'open' | 'upcoming' | 'past';
export type Extra = 'online' | 'onground' | 'solo' | 'team' | 'notJoined';

export interface EventFilterState {
  q: string;
  when: When;
  category: Category | 'All';
  extras: Set<Extra>;
}

export const EMPTY_FILTERS: EventFilterState = { q: '', when: 'all', category: 'All', extras: new Set() };

const WHEN: { id: When; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'open', label: 'Open now' },
  { id: 'upcoming', label: 'Coming up' },
  { id: 'past', label: 'Past' },
];

const EXTRAS: { id: Extra; label: string }[] = [
  { id: 'online', label: 'Online' },
  { id: 'onground', label: 'On ground' },
  { id: 'solo', label: 'Solo' },
  { id: 'team', label: 'Team' },
  { id: 'notJoined', label: 'Not joined yet' },
];

export const isFiltered = (f: EventFilterState) => Boolean(f.q.trim()) || f.when !== 'all' || f.category !== 'All' || f.extras.size > 0;

/**
 * The events page's filter panel: search, when, category (with how many
 * events each would show) and a row of narrowing chips. Plain words only;
 * every chip says what it does. One card, so the filters read as one tool.
 *
 * Radii: card 16px with 12px padding; inner controls 8px (segments 6px
 * inside a 2px track), chips full.
 */
export const EventFilters: React.FC<{
  value: EventFilterState;
  onChange: (f: EventFilterState) => void;
  categoryCounts: Record<Category | 'All', number>;
  total: number;
}> = ({ value, onChange, categoryCounts, total }) => {
  const set = (patch: Partial<EventFilterState>) => onChange({ ...value, ...patch });
  const toggle = (x: Extra) => {
    const next = new Set(value.extras);
    if (next.has(x)) next.delete(x);
    else {
      next.add(x);
      // Opposites cannot both be on.
      if (x === 'online') next.delete('onground');
      if (x === 'onground') next.delete('online');
      if (x === 'solo') next.delete('team');
      if (x === 'team') next.delete('solo');
    }
    set({ extras: next });
  };

  return (
    <div className="space-y-3 rounded-[16px] border border-hairline bg-surface-raised p-3 sm:p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <label className="relative block min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" aria-hidden />
          <input
            type="search"
            value={value.q}
            onChange={(e) => set({ q: e.target.value })}
            placeholder="Search by name or place"
            aria-label="Search events"
            className="h-11 w-full rounded-[8px] border border-hairline bg-surface pl-9 pr-3 text-[0.9375rem] text-ink placeholder:text-ink-faint focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20"
          />
        </label>
        <div role="radiogroup" aria-label="When" className="no-scrollbar -mx-1 flex overflow-x-auto px-1">
          <div className="inline-flex shrink-0 rounded-[8px] bg-surface-sunken p-0.5">
            {WHEN.map((w) => (
              <button
                key={w.id}
                type="button"
                role="radio"
                aria-checked={value.when === w.id}
                onClick={() => set({ when: w.id })}
                className={cn('h-10 shrink-0 rounded-[6px] px-3.5 text-[0.875rem] font-semibold transition-colors', value.when === w.id ? 'bg-surface-raised text-ink shadow-e-1' : 'text-ink-muted hover:text-ink')}
              >
                {w.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="no-scrollbar -mx-1 flex items-center gap-1.5 overflow-x-auto px-1" role="radiogroup" aria-label="Category">
        {(['All', ...CATEGORIES] as const).map((c) => {
          const on = value.category === c;
          return (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => set({ category: c })}
              className={cn(
                'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[0.8125rem] font-semibold transition-colors',
                on ? 'border-ink bg-ink text-surface' : 'border-hairline bg-surface text-ink hover:border-hairline-strong'
              )}
            >
              {c === 'All' ? 'All categories' : c}
              <span className={cn('nums', on ? 'text-surface/70' : 'text-ink-faint')}>{categoryCounts[c] ?? 0}</span>
            </button>
          );
        })}
        <span aria-hidden className="mx-1 h-5 w-px shrink-0 bg-hairline" />
        {EXTRAS.map((x) => {
          const on = value.extras.has(x.id);
          return (
            <button
              key={x.id}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(x.id)}
              className={cn(
                'inline-flex h-9 shrink-0 items-center gap-1 rounded-full border px-3 text-[0.8125rem] font-semibold transition-colors',
                on ? 'border-brand bg-brand/10 text-brand' : 'border-dashed border-hairline-strong text-ink-muted hover:text-ink'
              )}
            >
              {on && <Check className="h-3.5 w-3.5" aria-hidden />}
              {x.label}
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-hairline pt-2.5 text-[0.8125rem] text-ink-muted" aria-live="polite">
        <span className="nums">
          {total} event{total === 1 ? '' : 's'}
        </span>
        {isFiltered(value) && (
          <button type="button" onClick={() => onChange({ ...EMPTY_FILTERS, extras: new Set() })} className="inline-flex h-9 items-center gap-1 rounded-[8px] px-2 font-semibold text-ink hover:bg-surface-sunken">
            <X className="h-3.5 w-3.5" aria-hidden /> Clear filters
          </button>
        )}
      </div>
    </div>
  );
};

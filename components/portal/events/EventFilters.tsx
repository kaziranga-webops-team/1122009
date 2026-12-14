'use client';

import React from 'react';
import { Check, X } from 'lucide-react';
import { cn } from '@/lib/core/utils';
import { CATEGORIES, type Category } from '@/lib/portal/forYou';
import { FilterDropdown } from '@/components/portal/ui/FilterDropdown';

export type When = 'all' | 'open' | 'upcoming' | 'past';
export type Format = 'any' | 'online' | 'onground';
export type Entry = 'any' | 'solo' | 'team';

/** Search lives in the top bar (it filters this page there); these narrow it further. */
export interface EventFilterState {
  when: When;
  category: Category | 'All';
  format: Format;
  entry: Entry;
  notJoined: boolean;
}

export const EMPTY_FILTERS: EventFilterState = { when: 'all', category: 'All', format: 'any', entry: 'any', notJoined: false };

export const isFiltered = (f: EventFilterState) =>
  f.when !== 'all' || f.category !== 'All' || f.format !== 'any' || f.entry !== 'any' || f.notJoined;

/**
 * The events page's filters: one quiet row of dropdown pills (when,
 * category with how many each would show, format, solo or team) and a
 * "Not joined yet" switch, then how many events show and a way to clear.
 * Each pill names its filter until something is chosen, then names the
 * choice in the house green.
 */
export const EventFilters: React.FC<{
  value: EventFilterState;
  onChange: (f: EventFilterState) => void;
  categoryCounts: Record<Category | 'All', number>;
  total: number;
  searching: boolean;
}> = ({ value, onChange, categoryCounts, total, searching }) => {
  const set = (patch: Partial<EventFilterState>) => onChange({ ...value, ...patch });

  return (
    <div className="flex flex-wrap items-center gap-2">
      <FilterDropdown<When>
        label="When"
        value={value.when}
        onChange={(when) => set({ when })}
        options={[
          { id: 'all', label: 'Any time' },
          { id: 'open', label: 'Open now' },
          { id: 'upcoming', label: 'Coming up' },
          { id: 'past', label: 'Past' },
        ]}
      />
      <FilterDropdown<Category | 'All'>
        label="Category"
        value={value.category}
        onChange={(category) => set({ category })}
        options={[{ id: 'All', label: 'All categories', count: categoryCounts.All ?? 0 }, ...CATEGORIES.map((c) => ({ id: c, label: c, count: categoryCounts[c] ?? 0 }))]}
      />
      <FilterDropdown<Format>
        label="Format"
        value={value.format}
        onChange={(format) => set({ format })}
        options={[
          { id: 'any', label: 'Online or on ground' },
          { id: 'online', label: 'Online' },
          { id: 'onground', label: 'On ground' },
        ]}
      />
      <FilterDropdown<Entry>
        label="Entry"
        value={value.entry}
        onChange={(entry) => set({ entry })}
        options={[
          { id: 'any', label: 'Solo or team' },
          { id: 'solo', label: 'Solo' },
          { id: 'team', label: 'Team' },
        ]}
      />
      <button
        type="button"
        aria-pressed={value.notJoined}
        onClick={() => set({ notJoined: !value.notJoined })}
        className={cn(
          'inline-flex h-10 items-center gap-1.5 rounded-full border px-4 text-[0.875rem] font-semibold transition-colors',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
          value.notJoined ? 'border-brand/50 bg-brand/10 text-brand' : 'border-hairline bg-surface-raised text-ink hover:border-hairline-strong'
        )}
      >
        {value.notJoined && <Check className="h-4 w-4" aria-hidden />}
        Not joined yet
      </button>

      <span className="ml-auto flex items-center gap-1 pl-1 text-[0.85rem] text-ink-muted" aria-live="polite">
        <span className="nums">
          {total} event{total === 1 ? '' : 's'}
          {searching ? ' found' : ''}
        </span>
        {isFiltered(value) && (
          <button
            type="button"
            onClick={() => onChange(EMPTY_FILTERS)}
            className="ml-1 inline-flex h-9 items-center gap-1 rounded-full px-3 font-semibold text-ink hover:bg-surface-sunken"
          >
            <X className="h-3.5 w-3.5" aria-hidden /> Clear
          </button>
        )}
      </span>
    </div>
  );
};

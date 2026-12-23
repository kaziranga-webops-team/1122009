'use client';

import React from 'react';
import { Check, X } from 'lucide-react';
import { cn } from '@/lib/core/utils';
import type { Category } from '@/lib/portal/forYou';
import { FilterDropdown } from '@/components/portal/ui/FilterDropdown';

export type When = 'all' | 'open' | 'upcoming' | 'past';

/**
 * Search lives in the top bar (it filters this page there); the category is
 * the switch beside the page title (`CategorySwitch`); these narrow it further.
 */
export interface EventFilterState {
  when: When;
  category: Category | 'All';
  notJoined: boolean;
}

export const EMPTY_FILTERS: EventFilterState = { when: 'all', category: 'All', notJoined: false };

export const isFiltered = (f: EventFilterState) => f.when !== 'all' || f.category !== 'All' || f.notJoined;

/**
 * The events page's filters under the title: when, a "Not joined yet"
 * switch, then how many events show and a way to clear.
 */
export const EventFilters: React.FC<{
  value: EventFilterState;
  onChange: (f: EventFilterState) => void;
  total: number;
  searching: boolean;
  /** Shown first in the row: the festival chip when the page is narrowed to one. */
  lead?: React.ReactNode;
  /** Organisers see past events; members see ended events only until results are out. */
  organiser?: boolean;
}> = ({ value, onChange, total, searching, lead, organiser = false }) => {
  const set = (patch: Partial<EventFilterState>) => onChange({ ...value, ...patch });
  const rowFiltered = value.when !== 'all' || value.notJoined;

  return (
    <div className="flex flex-wrap items-center gap-2">
      {lead}
      <FilterDropdown<When>
        label="When"
        value={value.when}
        onChange={(when) => set({ when })}
        options={[
          { id: 'all', label: 'Any time' },
          { id: 'open', label: 'Open now' },
          { id: 'upcoming', label: 'Coming up' },
          { id: 'past', label: organiser ? 'Past' : 'Waiting for results' },
        ]}
      />
      <button
        type="button"
        aria-pressed={value.notJoined}
        onClick={() => set({ notJoined: !value.notJoined })}
        className={cn(
          'inline-flex h-10 items-center gap-1.5 rounded-[10px] border px-4 text-[0.875rem] font-semibold transition-colors',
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
        {rowFiltered && (
          <button
            type="button"
            onClick={() => set({ when: 'all', notJoined: false })}
            className="ml-1 inline-flex h-9 items-center gap-1 rounded-[8px] px-3 font-semibold text-ink hover:bg-surface-sunken"
          >
            <X className="h-3.5 w-3.5" aria-hidden /> Clear
          </button>
        )}
      </span>
    </div>
  );
};

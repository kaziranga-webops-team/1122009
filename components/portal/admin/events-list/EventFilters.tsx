'use client';

import { EVENT_STATUSES, eventStatusLabel } from '@/lib/portal/eventStatus';
import type { MainEvent } from '@/types/portal';
import { SearchInput } from '@/components/portal/ui/SearchInput';
import { FilterSelect } from '@/components/portal/ui/FilterSelect';
import { FilterToolbar } from '@/components/portal/ui/FilterToolbar';
import { Calendar, Filter } from 'lucide-react';

interface EventFiltersProps {
  totalCount: number;
  filteredCount: number;
  hasActiveFilters: boolean;
  onReset: () => void;
  mainEvents: MainEvent[];
  searchQuery: string;
  setSearchQuery: (value: string) => void;
  selectedMainEventId: string;
  setSelectedMainEventId: (value: string) => void;
  selectedStatus: string;
  setSelectedStatus: (value: string) => void;
}

/** Search plus the festival and status filters. */
export function EventFilters({
  totalCount,
  filteredCount,
  hasActiveFilters,
  onReset,
  mainEvents,
  searchQuery,
  setSearchQuery,
  selectedMainEventId,
  setSelectedMainEventId,
  selectedStatus,
  setSelectedStatus,
}: EventFiltersProps) {
  return (
    <FilterToolbar
      variant="bare"
      totalCount={totalCount}
      filteredCount={filteredCount}
      filterTitle="Filter events"
      filterCount={
        (selectedMainEventId !== 'ALL' ? 1 : 0) +
        (selectedStatus !== 'ALL' ? 1 : 0)
      }
      hasActiveFilters={hasActiveFilters}
      onReset={onReset}
      search={
        <SearchInput
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search events by title, venue or description…"
          aria-label="Search events"
        />
      }
      filters={
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-micro font-display font-semibold text-ink-muted">
              Festival
            </label>
            <FilterSelect
              value={selectedMainEventId}
              onChange={setSelectedMainEventId}
              options={[
                { value: 'ALL', label: 'All festivals' },
                ...mainEvents.map((m) => ({ value: m.id, label: m.name })),
              ]}
              icon={<Calendar />}
              ariaLabel="Filter by festival"
              containerClassName="w-full"
            />
          </div>

          <div className="space-y-1.5 pt-2 border-t border-hairline">
            <label className="block text-micro font-display font-semibold text-ink-muted">
              Status
            </label>
            <FilterSelect
              value={selectedStatus}
              onChange={setSelectedStatus}
              options={[
                { value: 'ALL', label: 'All statuses' },
                ...EVENT_STATUSES.map((s) => ({ value: s, label: eventStatusLabel(s) })),
              ]}
              icon={<Filter />}
              ariaLabel="Filter by status"
              containerClassName="w-full"
            />
          </div>
        </div>
      }
    />
  );
}

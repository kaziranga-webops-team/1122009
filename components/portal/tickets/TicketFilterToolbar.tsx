'use client';

import { MainEvent } from '@/types/portal';
import { SearchInput } from '@/components/portal/ui/SearchInput';
import { FilterSelect } from '@/components/portal/ui/FilterSelect';
import { FilterToolbar } from '@/components/portal/ui/FilterToolbar';
import { Calendar, CheckCircle2 } from 'lucide-react';
import type { TicketStatusFilter } from './types';

interface TicketFilterToolbarProps {
  /** Live (not cancelled) registrations. */
  activeCount: number;
  filteredCount: number;
  confirmedCount: number;
  pendingCount: number;
  mainEvents: MainEvent[];
  searchQuery: string;
  setSearchQuery: (value: string) => void;
  statusFilter: TicketStatusFilter;
  setStatusFilter: (value: TicketStatusFilter) => void;
  festivalFilter: string;
  setFestivalFilter: (value: string) => void;
  hasActiveFilters: boolean;
  resetFilters: () => void;
}

export function TicketFilterToolbar({
  activeCount,
  filteredCount,
  confirmedCount,
  pendingCount,
  mainEvents,
  searchQuery,
  setSearchQuery,
  statusFilter,
  setStatusFilter,
  festivalFilter,
  setFestivalFilter,
  hasActiveFilters,
  resetFilters,
}: TicketFilterToolbarProps) {
  return (
    <FilterToolbar
      variant="bare"
      totalCount={activeCount}
      filteredCount={filteredCount}
      countLabel="registrations"
      filterTitle="Filter registrations"
      filterCount={
        (statusFilter !== 'ALL' ? 1 : 0) +
        (festivalFilter !== 'ALL' ? 1 : 0)
      }
      hasActiveFilters={hasActiveFilters}
      onReset={resetFilters}
      search={
        <SearchInput
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search by event title, team name or category…"
          aria-label="Search my registrations"
        />
      }
      filters={
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-micro font-display font-semibold text-ink-muted">
              Registration Status
            </label>
            <FilterSelect
              value={statusFilter}
              onChange={(val) => setStatusFilter(val as typeof statusFilter)}
              options={[
                { value: 'ALL', label: `All (${activeCount})` },
                { value: 'CONFIRMED', label: `Confirmed (${confirmedCount})` },
                ...(pendingCount > 0
                  ? [{ value: 'PENDING', label: `Pending Action (${pendingCount})` }]
                  : []),
              ]}
              icon={<CheckCircle2 className="w-4 h-4" />}
              ariaLabel="Filter registrations by status"
              containerClassName="w-full"
            />
          </div>

          {mainEvents.length > 1 && (
            <div className="space-y-1.5 pt-2 border-t border-hairline">
              <label className="block text-micro font-display font-semibold text-ink-muted">
                Festival
              </label>
              <FilterSelect
                value={festivalFilter}
                onChange={setFestivalFilter}
                options={[
                  { value: 'ALL', label: 'All Festivals' },
                  ...mainEvents.map((m) => ({ value: m.id, label: m.name })),
                ]}
                icon={<Calendar className="w-4 h-4" />}
                ariaLabel="Filter by festival"
                containerClassName="w-full"
              />
            </div>
          )}
        </div>
      }
    />
  );
}

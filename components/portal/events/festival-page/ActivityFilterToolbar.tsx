'use client';

import { SearchInput } from '@/components/portal/ui/SearchInput';
import { FilterSelect } from '@/components/portal/ui/FilterSelect';
import { FilterToolbar } from '@/components/portal/ui/FilterToolbar';
import { Layers, Clock } from 'lucide-react';
import { CATEGORIES, TIMINGS } from './constants';

interface ActivityFilterToolbarProps {
  totalCount: number;
  filteredCount: number;
  hasFilters: boolean;
  searchQuery: string;
  setSearchQuery: (value: string) => void;
  activeCategory: string;
  setActiveCategory: (value: string) => void;
  activeTiming: string;
  setActiveTiming: (value: string) => void;
  categoryCounts: Record<string, number>;
  timingCounts: Record<string, number>;
}

export function ActivityFilterToolbar({
  totalCount,
  filteredCount,
  hasFilters,
  searchQuery,
  setSearchQuery,
  activeCategory,
  setActiveCategory,
  activeTiming,
  setActiveTiming,
  categoryCounts,
  timingCounts,
}: ActivityFilterToolbarProps) {
  return (
    <FilterToolbar
      variant="bare"
      totalCount={totalCount}
      filteredCount={filteredCount}
      countLabel="activities"
      filterTitle="Filter activities"
      filterCount={(activeCategory !== 'All' ? 1 : 0) + (activeTiming !== 'All' ? 1 : 0)}
      hasActiveFilters={hasFilters}
      onReset={() => {
        setActiveCategory('All');
        setActiveTiming('All');
        setSearchQuery('');
      }}
      search={
        <SearchInput
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search activities by name, venue or description…"
          aria-label="Search activities"
        />
      }
      filters={
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-micro font-display font-semibold text-ink-muted">
              Category
            </label>
            <FilterSelect
              value={activeCategory}
              onChange={setActiveCategory}
              options={CATEGORIES.map((cat) => ({
                value: cat,
                label: `${cat === 'All' ? 'All categories' : cat} (${categoryCounts[cat] || 0})`,
              }))}
              icon={<Layers className="w-4 h-4" />}
              ariaLabel="Filter activities by category"
              containerClassName="w-full"
            />
          </div>

          <div className="space-y-1.5 pt-2 border-t border-hairline">
            <label className="block text-micro font-display font-semibold text-ink-muted">
              Status & Timeline
            </label>
            <FilterSelect
              value={activeTiming}
              onChange={setActiveTiming}
              options={TIMINGS.map((t) => ({
                value: t,
                label: `${t === 'All' ? 'Any status' : t} (${timingCounts[t] || 0})`,
              }))}
              icon={<Clock className="w-4 h-4" />}
              ariaLabel="Filter activities by status and timeline"
              containerClassName="w-full"
            />
          </div>
        </div>
      }
    />
  );
}

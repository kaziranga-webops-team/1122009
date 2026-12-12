'use client';

import React from 'react';
import { Calendar, Trophy, MapPin, GraduationCap, BookOpen } from 'lucide-react';
import { SearchInput } from '@/components/portal/ui/SearchInput';
import { FilterSelect } from '@/components/portal/ui/FilterSelect';
import { FilterToolbar } from '@/components/portal/ui/FilterToolbar';
import { CSVExportButton } from '../CSVExportButton';
import type { RegistrationFilters } from './useRegistrationFilters';

interface RegistrationFilterToolbarProps {
  /** All registrations before filtering. */
  totalCount: number;
  filters: RegistrationFilters;
}

export const RegistrationFilterToolbar: React.FC<RegistrationFilterToolbarProps> = ({
  totalCount,
  filters,
}) => {
  const {
    searchQuery,
    setSearchQuery,
    selectedMainEventId,
    setSelectedMainEventId,
    selectedEventId,
    setSelectedEventId,
    selectedRegion,
    setSelectedRegion,
    selectedLevel,
    setSelectedLevel,
    selectedProgramme,
    setSelectedProgramme,
    filteredData,
    hasActiveFilters,
    resetFilters,
    festivalOptions,
    eventOptions,
    regionOptions,
    levelOptions,
    programmeOptions,
  } = filters;

  return (
    <FilterToolbar
      variant="bare"
      totalCount={totalCount}
      filteredCount={filteredData.length}
      filterTitle="Filter registrations"
      filterCount={
        (selectedMainEventId !== 'ALL' ? 1 : 0) +
        (selectedEventId !== 'ALL' ? 1 : 0) +
        (selectedRegion !== 'ALL' ? 1 : 0) +
        (selectedLevel !== 'ALL' ? 1 : 0) +
        (selectedProgramme !== 'ALL' ? 1 : 0)
      }
      hasActiveFilters={hasActiveFilters}
      onReset={resetFilters}
      search={
        <SearchInput
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search by student name, email, phone or event…"
          aria-label="Search registrations"
        />
      }
      actions={
        <CSVExportButton
          registrations={filteredData}
          filename="filtered_registrations.csv"
          variant="secondary"
          responsive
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
              onChange={(val) => {
                setSelectedMainEventId(val);
                setSelectedEventId('ALL');
              }}
              options={festivalOptions}
              icon={<Calendar />}
              ariaLabel="Filter by festival"
              containerClassName="w-full"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-micro font-display font-semibold text-ink-muted">
              Activity / Sub-event
            </label>
            <FilterSelect
              value={selectedEventId}
              onChange={setSelectedEventId}
              options={eventOptions}
              icon={<Trophy />}
              ariaLabel="Filter by event"
              disabled={selectedMainEventId === 'ALL'}
              containerClassName="w-full"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-hairline">
            <div className="space-y-1.5">
              <label className="block text-micro font-display font-semibold text-ink-muted">
                Region
              </label>
              <FilterSelect
                value={selectedRegion}
                onChange={setSelectedRegion}
                options={regionOptions}
                icon={<MapPin />}
                ariaLabel="Filter by region"
                containerClassName="w-full"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-micro font-display font-semibold text-ink-muted">
                Academic Level
              </label>
              <FilterSelect
                value={selectedLevel}
                onChange={setSelectedLevel}
                options={levelOptions}
                icon={<GraduationCap />}
                ariaLabel="Filter by academic level"
                containerClassName="w-full"
              />
            </div>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-hairline">
            <label className="block text-micro font-display font-semibold text-ink-muted">
              Academic Programme
            </label>
            <FilterSelect
              value={selectedProgramme}
              onChange={setSelectedProgramme}
              options={programmeOptions}
              icon={<BookOpen />}
              ariaLabel="Filter by programme"
              containerClassName="w-full"
            />
          </div>
        </div>
      }
    />
  );
};

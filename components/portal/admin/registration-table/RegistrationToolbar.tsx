'use client';

import { Copy, Download, X } from 'lucide-react';
import { Button } from '@/components/portal/ui/Button';
import { FilterDropdown } from '@/components/portal/ui/FilterDropdown';
import type { RegistrationFilters } from './useRegistrationFilters';

const opts = (list: { value: string; label: string }[]) => list.map((o) => ({ id: o.value, label: o.label }));

/**
 * The registrations' filters as one row of dropdown pills (festival, event,
 * region, level, programme), then how many show, Clear, and Export. Search
 * is the top bar's. A pill is left out when it has nothing to choose
 * between (one event's own page has no Event pill).
 */
export function RegistrationToolbar({
  title,
  filters,
  total,
  onExport,
  onCopyEmails,
}: {
  /** The page's title, at the start of the row (left out on an event's own page). */
  title?: string;
  filters: RegistrationFilters;
  total: number;
  onExport: () => void;
  onCopyEmails: () => void;
}) {
  const f = filters;
  const shown = f.filteredData.length;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      {title ? <h1 className="mr-auto font-display text-title-lg font-extrabold text-ink">{title}</h1> : <span className="mr-auto" />}
      {f.festivalOptions.length > 2 && (
        <FilterDropdown
          label="Festival"
          value={f.selectedMainEventId}
          onChange={(v) => {
            f.setSelectedMainEventId(v);
            f.setSelectedEventId('ALL');
          }}
          options={opts(f.festivalOptions)}
        />
      )}
      {f.eventOptions.length > 2 && <FilterDropdown label="Event" value={f.selectedEventId} onChange={f.setSelectedEventId} options={opts(f.eventOptions)} />}
      <FilterDropdown label="Region" value={f.selectedRegion} onChange={f.setSelectedRegion} options={opts(f.regionOptions)} />
      <FilterDropdown label="Level" value={f.selectedLevel} onChange={f.setSelectedLevel} options={opts(f.levelOptions)} />
      <FilterDropdown label="Programme" value={f.selectedProgramme} onChange={f.setSelectedProgramme} options={opts(f.programmeOptions)} />

      <span className="flex items-center gap-1 pl-1 text-[0.85rem] text-ink-muted" aria-live="polite">
        <span className="nums">{shown === total ? `${total} ${total === 1 ? 'person' : 'people'}` : `${shown} of ${total}`}</span>
        {f.hasActiveFilters && (
          <button type="button" onClick={f.resetFilters} className="ml-1 inline-flex h-9 items-center gap-1 rounded-[8px] px-3 font-semibold text-ink hover:bg-surface-sunken">
            <X className="h-3.5 w-3.5" aria-hidden /> Clear
          </button>
        )}
      </span>
      <Button variant="ghost" size="icon" onClick={onCopyEmails} disabled={shown === 0} aria-label="Copy everyone's email" title="Copy everyone's email">
        <Copy className="h-4 w-4" />
      </Button>
      <Button variant="secondary" size="sm" onClick={onExport} disabled={shown === 0} leftIcon={<Download className="h-4 w-4" />}>
        Export
      </Button>
    </div>
  );
}

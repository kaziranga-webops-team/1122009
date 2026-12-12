'use client';

import { Plus, RefreshCw } from 'lucide-react';
import { Button } from '@/components/portal/ui/Button';
import { SearchInput } from '@/components/portal/ui/SearchInput';
import { cn } from '@/lib/core/utils';
import type { ContentRow } from '@/lib/portal/contentClient';
import { tenureLabel } from '@/lib/council/council';
import { SORTS, toolSelect } from './constants';
import type { SortKey } from './types';
import type { CouncilYears } from './useCouncilYears';
import type { ListView } from './useListView';
import { tenureOfRow } from './utils';

/** One toolbar: year, search, sort, filters, count, actions. */
export function Toolbar({
  council: { years, year, showAll, extraYear, pickYear },
  view: { sort, setSort, filters, setFilters, filterFields, visible, filtering },
  isCouncil,
  rows,
  loading,
  loadError,
  query,
  setQuery,
  labels,
  noun,
  nextYear,
  hasOrder,
  orderHelp,
  orderNote,
  wide,
  mayCreate,
  addDisabled,
  onRefresh,
  onCreate,
}: {
  council: CouncilYears;
  view: ListView;
  isCouncil: boolean;
  rows: ContentRow[];
  loading: boolean;
  loadError: string | null;
  query: string;
  setQuery: (value: string) => void;
  labels: { title: string; singular: string };
  noun: string;
  nextYear: string;
  hasOrder: boolean;
  orderHelp: string;
  orderNote: string;
  wide: boolean;
  mayCreate: boolean;
  addDisabled: boolean;
  onRefresh: () => void;
  onCreate: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {isCouncil && !loading && !loadError && (
        <select aria-label="Council year" value={showAll ? 'all' : year} onChange={(e) => pickYear(e.target.value)} className={cn(toolSelect, 'font-semibold')}>
          {years.map((y) => (
            <option key={y} value={y}>
              {tenureLabel(y)} · {rows.filter((r) => tenureOfRow(r) === y).length}
            </option>
          ))}
          <option value="all">All years · {rows.length}</option>
          {mayCreate && !extraYear && <option value="__next__">+ Start {tenureLabel(nextYear)}</option>}
        </select>
      )}
      <SearchInput value={query} onChange={setQuery} size="sm" placeholder={`Search ${noun}…`} containerClassName="w-full sm:w-56" />
      {!loading && !loadError && rows.length > 1 && (
        <>
          <select aria-label="Sort" title={hasOrder ? orderHelp : undefined} value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className={toolSelect}>
            {SORTS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          {filterFields.map(({ f, values }) => (
            <select
              key={f.name}
              aria-label={f.label}
              value={filters[f.name] ?? ''}
              onChange={(e) => setFilters((x) => ({ ...x, [f.name]: e.target.value }))}
              className={cn(toolSelect, 'sm:max-w-[11rem]', filters[f.name] && 'border-brand font-semibold')}
            >
              <option value="">{`Any ${f.label.toLowerCase()}`}</option>
              {values.map((v) => (
                <option key={v} value={v}>
                  {v} ({rows.filter((r) => String(r[f.name] ?? '').trim() === v).length})
                </option>
              ))}
            </select>
          ))}
          {filtering && (
            <button type="button" onClick={() => setFilters({})} className="h-9 rounded-lg px-2.5 text-[0.8125rem] font-semibold text-brand hover:bg-surface-sunken">
              Clear
            </button>
          )}
        </>
      )}
      <span className="ml-auto whitespace-nowrap text-caption text-ink-faint">
        {loading ? 'Loading…' : visible.length === rows.length ? `${rows.length} ${rows.length === 1 ? labels.singular : noun}` : `${visible.length} of ${rows.length}`}
      </span>
      {hasOrder && !loading && !loadError && rows.length > 1 && (orderNote || !wide) && (
        <p aria-live="polite" className={cn('text-caption text-ink-muted', !wide && 'order-last basis-full')}>
          {orderNote || orderHelp}
        </p>
      )}
      <Button variant="ghost" size="icon" aria-label="Refresh" title="Refresh" onClick={onRefresh}>
        <RefreshCw className="h-4 w-4" />
      </Button>
      {mayCreate && (
        <Button size="sm" onClick={onCreate} leftIcon={<Plus className="h-4 w-4" />} disabled={addDisabled}>
          Add {labels.singular}
        </Button>
      )}
    </div>
  );
}

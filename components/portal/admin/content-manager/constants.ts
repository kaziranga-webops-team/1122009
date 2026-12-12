import type { ContentResource } from '@/lib/portal/permissions';
import type { SortKey } from './types';

/** The field that holds each list's real date; the rest sort by when they were added. */
export const DATE_FIELD: Partial<Record<ContentResource, string>> = {
  events: 'starts_at',
  meetups: 'starts_at',
  revision_sessions: 'held_at',
  academic_dates: 'starts_on',
};

export const SORTS: { value: SortKey; label: string }[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'site', label: 'Website order' },
  { value: 'az', label: 'A to Z' },
];

/** Small dropdowns for the toolbar. */
export const toolSelect =
  // On phones they share each row evenly instead of stacking one per line.
  'ed-select h-9 min-w-0 flex-1 basis-[calc(50%-0.25rem)] sm:flex-none sm:basis-auto rounded-lg border border-hairline bg-surface-sunken pl-3 !pr-8 [background-position:right_0.5rem_center] text-[0.8125rem] text-ink';

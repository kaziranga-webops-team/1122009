'use client';

import React, { useMemo, useState } from 'react';
import { Eye, SearchX } from 'lucide-react';
import { Registration, EventItem, MainEvent } from '@/types/portal';
import { Button } from '@/components/portal/ui/Button';
import { EmptyState } from '@/components/portal/ui/EmptyState';
import { DataTable } from '@/components/portal/ui/DataTable';
import { DataSheet, sheetToCsv } from '@/components/portal/ui/DataSheet';
import { useToast } from '@/components/portal/ui/Toast';
import { useWideScreen } from '@/components/portal/admin/content-manager/useWideScreen';
import { useFullWindow } from '@/components/portal/admin/content-manager/useFullWindow';
import { downloadCsvFile } from '@/lib/portal/utils/exportCsv';
import { usePageSearch } from '@/lib/portal/pageSearch';
import { useRegistrationFilters } from './useRegistrationFilters';
import { RegistrationToolbar } from './RegistrationToolbar';
import { RegistrationDetailModal } from './RegistrationDetailModal';
import { getRegistrationColumns } from './columns';
import { registrationSheetColumns } from './sheetColumns';

interface RegistrationTableProps {
  registrations: Registration[];
  events: EventItem[];
  mainEvents: MainEvent[];
  /** Open already filtered to this event (links from Home and the events list). */
  initialEventId?: string | null;
  /** The Registrations page: on a laptop the sheet fills the window. */
  fill?: boolean;
  /** The page's title, shown at the start of the controls row. */
  title?: string;
}

/**
 * Who registered, as a sheet on laptops (the website editor's sheet: one row
 * a person, one column a detail, and for one event a column for each of its
 * questions) and as cards on phones. Search is the top bar's; the filters
 * are a row of dropdowns; Export downloads exactly what is shown, and Copy
 * emails copies everyone shown. Registrations are read here, never changed.
 */
export const RegistrationTable: React.FC<RegistrationTableProps> = ({ registrations, events, mainEvents, initialEventId, fill = false, title }) => {
  const toast = useToast();
  const wide = useWideScreen();
  const search = usePageSearch('Search registrations');
  const filters = useRegistrationFilters(registrations, events, mainEvents, initialEventId, search);
  const { filteredData, hasActiveFilters, resetFilters } = filters;
  const [open, setOpen] = useState<Registration | null>(null);

  // One event chosen (or the only one, on an event's own page): its questions become columns.
  const event = events.length === 1 ? events[0] : (events.find((e) => e.id === filters.selectedEventId) ?? null);
  const sheetColumns = useMemo(() => registrationSheetColumns(event, !event), [event]);
  useFullWindow(fill && wide && registrations.length > 0);

  const exportShown = () => {
    const name = (event?.name || 'registrations').replace(/[^a-z0-9]+/gi, '_').toLowerCase();
    downloadCsvFile(sheetToCsv(sheetColumns, filteredData), `kaziranga_${name}.csv`);
    toast.success('Export ready', `${filteredData.length} ${filteredData.length === 1 ? 'registration' : 'registrations'} downloaded.`);
  };
  const copyEmails = async () => {
    const emails = Array.from(new Set(filteredData.map((r) => r.emailSnapshot).filter(Boolean)));
    if (!emails.length) return;
    await navigator.clipboard.writeText(emails.join(', '));
    toast.success(`${emails.length} email ${emails.length === 1 ? 'address' : 'addresses'} copied`);
  };

  const empty = (
    <EmptyState
      icon={<SearchX />}
      title="No matching registrations"
      description={hasActiveFilters || search.trim() ? 'Try a different word, or clear the filters.' : 'Registrations will appear here as students register.'}
      action={
        hasActiveFilters && (
          <Button variant="secondary" onClick={resetFilters}>
            Clear filters
          </Button>
        )
      }
    />
  );

  return (
    <div {...(fill && wide ? { 'data-sheet-manager': '' } : {})} className="space-y-4">
      <RegistrationToolbar title={title} filters={filters} total={registrations.length} onExport={exportShown} onCopyEmails={copyEmails} />

      {wide ? (
        <div className={fill ? 'flex min-h-0 flex-1 flex-col' : undefined}>
          <DataSheet
            inline={!fill}
            columns={sheetColumns}
            rows={filteredData}
            rowKey={(r) => r.id}
            onRowClick={setOpen}
            rowLabel={(r) => `${r.nameSnapshot}'s registration`}
            caption="Registrations"
            empty={empty}
          />
        </div>
      ) : (
        <DataTable
          columns={getRegistrationColumns()}
          rows={filteredData}
          rowKey={(r) => r.id}
          caption="Student registrations"
          onRowClick={setOpen}
          actions={(r) => (
            <Button
              size="icon"
              variant="ghost"
              aria-label={`View details for ${r.nameSnapshot}`}
              onClick={(e) => {
                e.stopPropagation();
                setOpen(r);
              }}
              className="w-9 h-9"
            >
              <Eye className="w-4 h-4" />
            </Button>
          )}
          empty={empty}
        />
      )}

      {open && <RegistrationDetailModal registration={open} onClose={() => setOpen(null)} />}
    </div>
  );
};

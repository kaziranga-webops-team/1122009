'use client';

import React, { useState } from 'react';
import { Registration, EventItem, MainEvent } from '@/types/portal';
import { Eye, ShieldAlert, SearchX } from 'lucide-react';
import { Button } from '@/components/portal/ui/Button';
import { EmptyState } from '@/components/portal/ui/EmptyState';
import { DataTable } from '@/components/portal/ui/DataTable';
import { useToast } from '@/components/portal/ui/Toast';
import { useRegistrationFilters } from './useRegistrationFilters';
import { RegistrationFilterToolbar } from './RegistrationFilterToolbar';
import { BulkActionBar } from './BulkActionBar';
import { RegistrationDetailModal } from './RegistrationDetailModal';
import { getRegistrationColumns } from './columns';

interface RegistrationTableProps {
  registrations: Registration[];
  events: EventItem[];
  mainEvents: MainEvent[];
  /** Open already filtered to this event (links from Home and the events list). */
  initialEventId?: string | null;
}

export const RegistrationTable: React.FC<RegistrationTableProps> = ({
  registrations,
  events,
  mainEvents,
  initialEventId,
}) => {
  const toast = useToast();
  const filters = useRegistrationFilters(registrations, events, mainEvents, initialEventId);
  const { filteredData, hasActiveFilters, resetFilters } = filters;
  const [selectedRegistration, setSelectedRegistration] = useState<Registration | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredData.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredData.map((r) => r.id)));
    }
  };

  const toggleSelectOne = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleCopySelectedEmails = async () => {
    const selectedRegs = filteredData.filter((r) => selectedIds.has(r.id));
    const emails = Array.from(new Set(selectedRegs.map((r) => r.emailSnapshot).filter(Boolean)));
    if (emails.length === 0) return;
    await navigator.clipboard.writeText(emails.join(', '));
    toast.success(`${emails.length} email addresses copied!`);
  };

  const columns = getRegistrationColumns({
    filteredData,
    selectedIds,
    toggleSelectAll,
    toggleSelectOne,
  });

  return (
    <div className="space-y-5">
      {/* ─── Controls Toolbar ─── */}
      <RegistrationFilterToolbar totalCount={registrations.length} filters={filters} />

      <p className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-signal-warn/10 border border-signal-warn/25 text-caption text-signal-warn">
        <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden />
        Admin accounts cannot edit or delete student registrations — historical event records stay
        intact.
      </p>

      {/* ─── Bulk Action Bar ─── */}
      {selectedIds.size > 0 && (
        <BulkActionBar
          selectedIds={selectedIds}
          filteredData={filteredData}
          onCopyEmails={handleCopySelectedEmails}
          onClear={() => setSelectedIds(new Set())}
        />
      )}

      <DataTable
        columns={columns}
        rows={filteredData}
        rowKey={(r) => r.id}
        caption="Student registrations"
        onRowClick={setSelectedRegistration}
        actions={(r) => (
          <Button
            size="icon"
            variant="ghost"
            aria-label={`View details for ${r.nameSnapshot}`}
            onClick={(e) => {
              e.stopPropagation();
              setSelectedRegistration(r);
            }}
            className="w-9 h-9"
          >
            <Eye className="w-4 h-4" />
          </Button>
        )}
        empty={
          <EmptyState
            icon={<SearchX />}
            title="No matching registrations"
            description={
              hasActiveFilters
                ? 'Try widening your search or resetting the filters.'
                : 'Registrations will appear here as students register.'
            }
            action={
              hasActiveFilters && (
                <Button variant="secondary" onClick={resetFilters}>
                  Reset filters
                </Button>
              )
            }
          />
        }
      />

      {/* ─── Detail modal ─── */}
      {selectedRegistration && (
        <RegistrationDetailModal
          registration={selectedRegistration}
          onClose={() => setSelectedRegistration(null)}
        />
      )}
    </div>
  );
};

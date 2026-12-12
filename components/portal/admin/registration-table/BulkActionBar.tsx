'use client';

import React from 'react';
import { Copy } from 'lucide-react';
import type { Registration } from '@/types/portal';
import { Button } from '@/components/portal/ui/Button';
import { CSVExportButton } from '../CSVExportButton';

interface BulkActionBarProps {
  selectedIds: Set<string>;
  filteredData: Registration[];
  onCopyEmails: () => void;
  onClear: () => void;
}

/** Shown while rows are ticked: copy their emails, export them, or clear the selection. */
export const BulkActionBar: React.FC<BulkActionBarProps> = ({
  selectedIds,
  filteredData,
  onCopyEmails,
  onClear,
}) => (
  <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-brand-soft/60 border border-brand/25 dark:bg-brand/15 dark:border-brand/35 shadow-sm">
    <div className="flex items-center gap-2.5 text-caption font-semibold text-brand dark:text-[rgb(var(--brand))]">
      <span className="w-6 h-6 rounded-full bg-brand text-brand-contrast dark:bg-[rgb(var(--brand))] dark:text-stage text-caption inline-grid place-items-center font-bold">
        {selectedIds.size}
      </span>
      <span>Selected of {filteredData.length} entries</span>
    </div>

    <div className="flex flex-wrap items-center gap-2">
      <Button
        variant="secondary"
        size="sm"
        onClick={onCopyEmails}
        leftIcon={<Copy className="w-3.5 h-3.5" />}
      >
        Copy Emails
      </Button>
      <CSVExportButton
        registrations={filteredData.filter((r) => selectedIds.has(r.id))}
        filename="selected_registrations.csv"
        variant="secondary"
      />
      <Button
        variant="ghost"
        size="sm"
        onClick={onClear}
      >
        Clear
      </Button>
    </div>
  </div>
);

import { ExternalLink } from 'lucide-react';
import type { Registration } from '@/types/portal';
import { Badge } from '@/components/portal/ui/Badge';
import type { Column } from '@/components/portal/ui/DataTable';
import { isUrl } from './utils';

/** The phone cards' fields (laptops get the sheet: sheetColumns.tsx). */
export function getRegistrationColumns(): Column<Registration>[] {
  return [
    {
      id: 'student',
      header: 'Student',
      primary: true,
      sortValue: (r) => r.nameSnapshot,
      cell: (r) => (
        <div className="min-w-0">
          <div className="font-semibold text-ink truncate">{r.nameSnapshot}</div>
          <div className="text-micro font-mono text-ink-faint truncate">{r.emailSnapshot}</div>
        </div>
      ),
    },
    {
      id: 'event',
      header: 'Event',
      sortValue: (r) => r.eventTitle || '',
      // One line per row, as in any spreadsheet: long names are cut, the full name is on hover and in the row's details.
      cell: (r) => (
        <span className="block max-w-[16rem] truncate text-ink-muted" title={r.eventTitle || undefined}>
          {r.eventTitle || 'Event'}
        </span>
      ),
    },
    {
      id: 'phone',
      header: 'Phone',
      cell: (r) => <span className="nums whitespace-nowrap text-ink-muted">{r.phoneSnapshot || '—'}</span>,
    },
    {
      id: 'region',
      header: 'Region',
      sortValue: (r) => r.regionSnapshot || '',
      cell: (r) => <span className="text-ink-muted">{r.regionSnapshot || '—'}</span>,
    },
    {
      id: 'programme',
      header: 'Programme',
      sortValue: (r) => r.programmeSnapshot || '',
      cell: (r) => (
        <div className="min-w-0">
          <div className="text-ink truncate">{r.programmeSnapshot || '—'}</div>
          <div className="text-micro text-ink-faint">{r.levelSnapshot}</div>
        </div>
      ),
    },
    {
      id: 'submission',
      header: 'Submission',
      cell: (r) =>
        r.submissionContent ? (
          isUrl(r.submissionContent) ? (
            <a
              href={r.submissionContent}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              title={r.submissionContent}
              className="inline-flex items-center gap-1 font-semibold text-brand hover:underline"
            >
              Link
              <ExternalLink className="w-3 h-3" aria-hidden />
            </a>
          ) : (
            <span
              className="text-ink-muted truncate block max-w-[10rem]"
              title={r.submissionContent}
            >
              {r.submissionContent}
            </span>
          )
        ) : (
          <span className="text-ink-faint">—</span>
        ),
    },
    {
      id: 'status',
      header: 'Status',
      sortValue: (r) => r.status,
      cell: (r) => (
        <Badge tone={r.status === 'CONFIRMED' ? 'live' : 'danger'} size="sm">
          {r.status}
        </Badge>
      ),
    },
  ];
}

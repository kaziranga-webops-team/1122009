import { ExternalLink } from 'lucide-react';
import type { EventItem, Registration } from '@/types/portal';
import { Badge } from '@/components/portal/ui/Badge';
import type { SheetColumn } from '@/components/portal/ui/DataSheet';
import { isUrl } from './utils';

const day = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
const when = (iso?: string | null) => {
  const d = iso ? new Date(iso) : null;
  return d && !Number.isNaN(d.getTime()) ? day.format(d) : '';
};
const answer = (v: unknown) => (Array.isArray(v) ? v.join(', ') : v === null || v === undefined ? '' : String(v));

/**
 * The registrations sheet's columns, like a form's response sheet: who, how
 * to reach them, where they are, their team and when they registered, then
 * (for one event) one column per question it asked, then the submission and
 * status. The event's name is a column only when several events are shown.
 */
export function registrationSheetColumns(event: EventItem | null, showEvent: boolean): SheetColumn<Registration>[] {
  const cols: SheetColumn<Registration>[] = [
    { id: 'name', label: 'Name', width: 200, value: (r) => r.nameSnapshot },
    { id: 'email', label: 'Email', width: 230, value: (r) => r.emailSnapshot },
  ];
  if (showEvent) cols.push({ id: 'event', label: 'Event', width: 230, value: (r) => r.eventTitle || '' });
  cols.push(
    { id: 'phone', label: 'Phone', width: 140, value: (r) => r.phoneSnapshot || '' },
    { id: 'region', label: 'Region', width: 120, value: (r) => r.regionSnapshot || '' },
    { id: 'level', label: 'Level', width: 110, value: (r) => r.levelSnapshot || '' },
    { id: 'programme', label: 'Programme', width: 220, value: (r) => r.programmeSnapshot || '' },
    { id: 'team', label: 'Team', width: 160, value: (r) => r.teamName || (r.registrationType === 'TEAM' ? 'Team' : 'Solo') },
    { id: 'registered', label: 'Registered', width: 150, value: (r) => when(r.createdAt), sortValue: (r) => r.createdAt || '', align: 'right' }
  );
  for (const q of event?.customQuestions ?? []) {
    cols.push({ id: `q:${q.id}`, label: q.question, width: 210, value: (r) => answer(r.customAnswers?.[q.id]) });
  }
  cols.push(
    {
      id: 'submission',
      label: 'Submission',
      width: 180,
      value: (r) => r.submissionContent || '',
      render: (r) =>
        !r.submissionContent ? (
          <span className="text-ink-faint">—</span>
        ) : isUrl(r.submissionContent) ? (
          <a
            href={r.submissionContent}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1 font-semibold text-brand hover:underline"
          >
            Open link <ExternalLink className="h-3 w-3" aria-hidden />
          </a>
        ) : (
          r.submissionContent
        ),
    },
    {
      id: 'status',
      label: 'Status',
      width: 130,
      value: (r) => (r.status === 'CONFIRMED' ? 'Confirmed' : r.status.charAt(0) + r.status.slice(1).toLowerCase()),
      render: (r) => (
        <Badge tone={r.status === 'CONFIRMED' ? 'live' : 'danger'} size="sm">
          {r.status === 'CONFIRMED' ? 'Confirmed' : r.status.charAt(0) + r.status.slice(1).toLowerCase()}
        </Badge>
      ),
    }
  );
  return cols;
}

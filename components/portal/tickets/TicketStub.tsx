'use client';

import Link from 'next/link';
import { Clock, MapPin, Upload, Users, type LucideIcon } from 'lucide-react';
import { PosterImage } from '@/components/portal/events/PosterImage';
import { dayFmt, eventHref, timeFmt, whenLabel } from '@/components/portal/home/blocks/utils';
import { cn } from '@/lib/core/utils';
import { formatDateWith, toDate } from '@/lib/portal/utils/safeDate';
import type { EventItem, Registration } from '@/types/portal';
import { placeOf, workOf } from './ticketInfo';

export type TicketAction = 'ticket' | 'edit' | 'cancel' | 'team' | 'work';

/** "On now, until Thu, 7 Jan" or "Tomorrow, 5:00 pm". */
function when(event: EventItem): string {
  const start = toDate(event.startDateTime);
  if (!start) return 'Date to be announced';
  if (start.getTime() <= Date.now()) {
    const until = formatDateWith(dayFmt, event.endDateTime);
    return until ? `On now, until ${until}` : 'On now';
  }
  return `${whenLabel(event.startDateTime)}, ${timeFmt.format(start)}`;
}

/** 36px to look at, 44px to tap (the ::after reaches past the edge). */
const BUTTON =
  'relative z-10 inline-flex h-9 items-center rounded-[8px] px-3 text-[0.8125rem] font-semibold transition-colors after:absolute after:-inset-y-1 after:inset-x-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand';

/** The team, or work to send: a tinted line inside the ticket that opens it. */
function Line({ icon: Icon, children, onClick, due }: { icon: LucideIcon; children: React.ReactNode; onClick: () => void; due?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(BUTTON, 'w-full gap-2 text-left', due ? 'bg-signal-warn/10 text-signal-warn hover:bg-signal-warn/20' : 'bg-surface-sunken text-ink hover:bg-hairline')}
    >
      <Icon className="h-4 w-4 shrink-0" aria-hidden />
      <span className="min-w-0 flex-1 truncate">{children}</span>
    </button>
  );
}

/**
 * One registration, as a small ticket: the whole poster on the stub, a tear
 * line, then what, when and where. The ticket opens the event; the buttons
 * along the bottom do the rest, with the same 12px of room on every side.
 * Team and work appear only when the event has them, and work still to send is
 * the one line in colour.
 *
 * Radii: ticket 16px, 12px padding; the poster and buttons 8px.
 */
export function TicketStub({ reg, event, onAction }: { reg: Registration; event: EventItem; onAction: (action: TicketAction, reg: Registration) => void }) {
  const work = workOf(reg, event);
  const team = Boolean(reg.teamId || reg.teamRole);
  const showWork = work && (work.open || work.sent);
  return (
    <article className="relative flex h-full flex-col rounded-[16px] border border-hairline bg-surface-raised p-3 transition-colors hover:border-hairline-strong">
      <div className="flex flex-1">
        <span className="relative block aspect-[4/5] w-[5rem] shrink-0 self-start overflow-hidden rounded-[8px]">
          <PosterImage src={event.coverImageUrl} width={200} />
        </span>
        <span aria-hidden className="mx-3 border-l-[1.5px] border-dashed border-hairline-strong" />
        <div className="min-w-0 flex-1">
          <h3 className="clamp-2 text-[0.9375rem] font-bold leading-snug text-ink">
            <Link
              href={eventHref(event)}
              className="after:absolute after:inset-0 after:rounded-[16px] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-brand"
            >
              {event.name}
            </Link>
          </h3>
          <ul className="mt-2 space-y-1 text-[0.8125rem] text-ink-muted">
            <li className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden />
              <span className="truncate font-semibold text-ink">{when(event)}</span>
            </li>
            <li className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
              <span className="truncate">{placeOf(event)}</span>
            </li>
          </ul>
          {reg.status === 'WAITLISTED' && <p className="mt-1.5 text-[0.8125rem] font-semibold text-signal-warn">On the waiting list</p>}
        </div>
      </div>

      {(team || showWork) && (
        <div className="mt-3 space-y-2">
          {team && (
            <Line icon={Users} onClick={() => onAction('team', reg)}>
              {reg.teamName ? `Team ${reg.teamName}` : 'Your team'}
            </Line>
          )}
          {showWork && (
            <Line icon={Upload} due={!work.sent} onClick={() => onAction('work', reg)}>
              {work.sent ? (work.open ? 'Work sent, change it' : 'Work sent') : `Send your work${work.due ? ` by ${dayFmt.format(new Date(work.due))}` : ''}`}
            </Line>
          )}
        </div>
      )}

      <div className="mt-3 flex items-center gap-2 border-t border-hairline pt-3">
        <button type="button" onClick={() => onAction('ticket', reg)} className={cn(BUTTON, 'bg-brand text-brand-contrast hover:bg-brand/90')}>
          Your ticket
        </button>
        <button type="button" onClick={() => onAction('edit', reg)} className={cn(BUTTON, 'border border-hairline-strong text-ink hover:bg-surface-sunken')}>
          Edit
        </button>
        <button type="button" onClick={() => onAction('cancel', reg)} className={cn(BUTTON, 'ml-auto text-ink-muted hover:bg-signal-danger/10 hover:text-signal-danger')}>
          Cancel
        </button>
      </div>
    </article>
  );
}

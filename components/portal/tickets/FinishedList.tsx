'use client';

import { useState } from 'react';
import Link from 'next/link';
import { PosterImage } from '@/components/portal/events/PosterImage';
import { eventHref } from '@/components/portal/home/blocks/utils';
import { formatDateWith } from '@/lib/portal/utils/safeDate';
import type { MyTicket } from './ticketInfo';

const FIRST = 6;
const dateFmt = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' });

/** What a finished event's row says after its date. */
function outcome({ reg, event }: MyTicket): string {
  if (!event) return 'No longer listed';
  const me = (reg.nameSnapshot || '').trim().toLowerCase();
  const team = (reg.teamName || '').trim().toLowerCase();
  const isMe = (v?: string) => {
    const who = (v || '').trim().toLowerCase();
    return Boolean(who) && (who === me || (Boolean(team) && who === team));
  };
  if (isMe(event.winner)) return 'You won';
  if (isMe(event.runnerUp1) || isMe(event.runnerUp2)) return 'Runner-up';
  return event.winner ? 'Results are out' : '';
}

/** Events already over: small rows, latest first, the older ones behind one button. */
export function FinishedList({ tickets }: { tickets: MyTicket[] }) {
  const [all, setAll] = useState(false);
  const shown = all ? tickets : tickets.slice(0, FIRST);
  return (
    <>
      <ul className="grid grid-cols-1 gap-x-4 rounded-[14px] border border-hairline bg-surface-raised p-1.5 sm:grid-cols-2 xl:grid-cols-3">
        {shown.map((t) => {
          const note = outcome(t);
          const inner = (
            <>
              <span className="relative block h-[3.125rem] w-10 shrink-0 overflow-hidden rounded-[5px]">
                <PosterImage src={t.event?.coverImageUrl} width={100} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[0.875rem] font-semibold text-ink">{t.event?.name || t.reg.eventTitle || 'An earlier event'}</span>
                <span className="block truncate text-[0.8125rem] text-ink-muted">
                  {formatDateWith(dateFmt, t.event?.startDateTime ?? t.reg.createdAt)}
                  {note && <span className={note.startsWith('You') || note === 'Runner-up' ? 'font-semibold text-signal-live' : undefined}>, {note.charAt(0).toLowerCase() + note.slice(1)}</span>}
                </span>
              </span>
            </>
          );
          return (
            <li key={t.reg.id}>
              {t.event ? (
                <Link href={eventHref(t.event)} className="flex items-center gap-3 rounded-[8px] p-2 transition-colors hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
                  {inner}
                </Link>
              ) : (
                <span className="flex items-center gap-3 p-2">{inner}</span>
              )}
            </li>
          );
        })}
      </ul>
      {tickets.length > FIRST && (
        <button type="button" onClick={() => setAll((v) => !v)} aria-expanded={all} className="mt-1 h-11 px-2 text-[0.875rem] font-semibold text-brand hover:underline underline-offset-4">
          {all ? 'Show fewer' : `Show all ${tickets.length}`}
        </button>
      )}
    </>
  );
}

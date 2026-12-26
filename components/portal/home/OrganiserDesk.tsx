'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CalendarClock, Check, ChevronRight, FilePen, Trophy, type LucideIcon } from 'lucide-react';
import type { EventItem } from '@/types/portal';
import { cn } from '@/lib/core/utils';
import { organiserQueue, organiserSummary, type QueueKind } from '@/lib/portal/organiserQueue';
import { formatDateWith } from '@/lib/portal/utils/safeDate';

const KIND: Record<QueueKind, { icon: LucideIcon; tone: string }> = {
  results: { icon: Trophy, tone: 'bg-accent/15 text-accent' },
  closing: { icon: CalendarClock, tone: 'bg-signal-warn/15 text-signal-warn' },
  draft: { icon: FilePen, tone: 'bg-surface-sunken text-ink-muted' },
};

/** Three rows is a glance; more waits in All events (Miller, and calm). */
const MAX_ROWS = 3;

type View = 'todo' | 'upcoming';

const dayFmt = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });

/** How full an event is: a thin bar and "41 of 64". Drafts say so instead. */
function SignUpMeter({ event, compact = false, className }: { event?: EventItem; compact?: boolean; className?: string }) {
  if (!event) return null;
  if (event.status === 'DRAFT') {
    return <span className={cn('text-[0.8125rem] text-ink-muted', className)}>Not published yet</span>;
  }
  if (event.googleForm) return <span className={cn('text-[0.8125rem] text-ink-muted', className)}>On a Google Form</span>;
  const signed = Number(event.currentRegistrationCount) || 0;
  const cap = event.maximumParticipants || 0;
  const pct = cap ? Math.min(100, Math.round((signed / cap) * 100)) : 0;
  return (
    <span className={cn('flex items-center gap-2', className)}>
      {cap > 0 && (
        <span className="h-1.5 w-24 shrink-0 overflow-hidden rounded-full bg-surface-sunken" aria-hidden>
          <span className={cn('block h-full rounded-full', pct >= 90 ? 'bg-signal-warn' : 'bg-brand')} style={{ width: `${pct}%` }} />
        </span>
      )}
      <span className="truncate text-[0.8125rem] text-ink-muted nums">
        {signed}
        {cap ? ` of ${cap}` : ''}
        {/* The row's own line already says "registered" in the To do view. */}
        {compact ? '' : ' registered'}
      </span>
    </span>
  );
}

/** The next events this organiser runs, soonest first. */
function upcoming(events: EventItem[], now = Date.now()): EventItem[] {
  return events
    .filter((e) => e.status !== 'DRAFT' && new Date(e.startDateTime).getTime() > now)
    .sort((a, b) => new Date(a.startDateTime).getTime() - new Date(b.startDateTime).getTime())
    .slice(0, MAX_ROWS);
}

/**
 * "Needs you": first on Home for anyone who runs events. Two views behind
 * one switch: To do (owed results, closing soon, drafts, in Linear's Focus
 * order, each with its action on the row) and Coming up (the next events
 * you run, with how full they are). Adding things lives on the + button and
 * the sidebar, so nothing here repeats them.
 *
 * Rows are a grid of fixed columns (icon, title, how full, action), so on a
 * wide screen they line up like a table and every action ends on one edge.
 * The card fills its row next to Next up, with All events on its bottom edge.
 *
 * Radii: card 16px; the switch 8px with 2px inner pills at 6px; rows sit
 * 8px in, so 8px; icon tiles 8px.
 */
export const OrganiserDesk: React.FC<{ events: EventItem[]; title: string; loading: boolean }> = ({ events, title, loading }) => {
  const queue = useMemo(() => organiserQueue(events), [events]);
  const summary = useMemo(() => organiserSummary(events), [events]);
  const next = useMemo(() => upcoming(events), [events]);
  const byId = useMemo(() => new Map(events.map((e) => [e.id, e])), [events]);
  const [view, setView] = useState<View>('todo');

  const counts = [
    `${summary.open} open`,
    summary.drafts ? `${summary.drafts} draft${summary.drafts === 1 ? '' : 's'}` : null,
    `${summary.signUps} registration${summary.signUps === 1 ? '' : 's'}`,
  ].filter(Boolean);

  const tabs: { id: View; label: string; count?: number }[] = [
    { id: 'todo', label: 'To do', count: queue.length },
    { id: 'upcoming', label: 'Coming up' },
  ];

  return (
    <section aria-labelledby="needs-you" className="flex flex-col rounded-[16px] border border-hairline bg-surface-raised">
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2 px-4 pt-4 sm:px-5">
        <div className="min-w-0">
          <h2 id="needs-you" className="font-display text-[1.0625rem] font-bold text-ink">
            {loading || queue.length ? 'Needs you' : 'All caught up'}
          </h2>
          <p className="mt-0.5 truncate text-[0.8125rem] text-ink-muted nums">
            {title}
            {!loading && ` · ${counts.join(' · ')}`}
          </p>
        </div>

        <div role="tablist" aria-label="Show" className="inline-flex rounded-[8px] bg-surface-sunken p-0.5">
          {tabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              type="button"
              aria-selected={view === t.id}
              aria-controls="desk-panel"
              onClick={() => setView(t.id)}
              className={cn(
                'h-10 rounded-[6px] px-3 text-[0.8125rem] font-semibold transition-colors',
                view === t.id ? 'bg-surface-raised text-ink shadow-e-1' : 'text-ink-muted hover:text-ink'
              )}
            >
              {t.label}
              {!loading && t.count ? <span className="ml-1.5 rounded-full bg-accent px-1.5 py-0.5 text-[0.6875rem] text-accent-contrast nums">{t.count}</span> : null}
            </button>
          ))}
        </div>
      </div>

      <div id="desk-panel" role="tabpanel" className="flex flex-1 flex-col p-2 pt-2">
        {loading ? (
          <div className="space-y-2" aria-hidden>
            {[0, 1].map((i) => (
              <div key={i} className="h-14 rounded-[8px] bg-surface-sunken" />
            ))}
          </div>
        ) : view === 'todo' ? (
          queue.length === 0 ? (
            <p className="flex items-center gap-2 px-2 py-3 text-[0.875rem] text-ink-muted">
              <Check className="h-4 w-4 text-brand" aria-hidden />
              Nothing needs you right now.
            </p>
          ) : (
            <ul>
              {queue.slice(0, MAX_ROWS).map((q) => {
                const { icon: Icon, tone } = KIND[q.kind];
                return (
                  <li key={`${q.kind}-${q.eventId}`}>
                    <Link
                      href={q.href}
                      className="group grid min-h-14 grid-cols-[2.25rem_minmax(0,1fr)_auto] items-center gap-3 rounded-[8px] px-2 py-2.5 transition-colors hover:bg-surface-sunken md:grid-cols-[2.25rem_minmax(0,1fr)_10rem_9.5rem]"
                    >
                      <span className={cn('grid h-9 w-9 place-items-center rounded-[8px]', tone)}>
                        <Icon className="h-[18px] w-[18px]" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[0.875rem] font-semibold text-ink">{q.title}</span>
                        <span className="block truncate text-[0.8125rem] text-ink-muted nums">{q.meta}</span>
                      </span>
                      {/* Wider screens use the row's middle for how full the event is. */}
                      <SignUpMeter event={byId.get(q.eventId)} compact className="hidden md:flex" />
                      {/* The job, said on the row, so the tap is never a guess. */}
                      <span className="justify-self-end whitespace-nowrap rounded-[6px] border border-hairline px-2.5 py-1.5 text-[0.75rem] font-semibold text-brand transition-colors group-hover:border-brand/40 group-hover:bg-brand/10">
                        {q.action}
                      </span>
                    </Link>
                  </li>
                );
              })}
              {queue.length > MAX_ROWS && (
                <li className="px-2 pb-1 pt-1.5 text-[0.8125rem] text-ink-muted">
                  {queue.length - MAX_ROWS} more in{' '}
                  <Link href="/admin/events" className="font-semibold text-brand hover:underline">
                    All events
                  </Link>
                </li>
              )}
            </ul>
          )
        ) : next.length === 0 ? (
          <p className="px-2 py-3 text-[0.875rem] text-ink-muted">Nothing you run is coming up yet.</p>
        ) : (
          <ul>
            {next.map((e) => {
              return (
                <li key={e.id}>
                  <Link href={`/admin/events/${e.id}`} className="group flex min-h-14 items-center gap-3 rounded-[8px] px-2 py-2.5 transition-colors hover:bg-surface-sunken">
                    <span className="grid w-11 shrink-0 text-center leading-none">
                      <span className="text-[0.6875rem] font-semibold text-ink-muted">{formatDateWith(dayFmt, e.startDateTime, '–').split(' ')[0].replace(',', '')}</span>
                      <span className="mt-1 font-display text-[1.25rem] font-bold text-ink nums">{new Date(e.startDateTime).getDate()}</span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[0.875rem] font-semibold text-ink">{e.name}</span>
                      <SignUpMeter event={e} className="mt-1" />
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-ink-faint group-hover:text-ink" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}

        <Link
          href="/admin/events"
          className="mt-auto flex h-11 items-center justify-center gap-1 rounded-[8px] text-[0.8125rem] font-semibold text-brand hover:bg-surface-sunken"
        >
          All events <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      </div>
    </section>
  );
};

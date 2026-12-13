'use client';

import React from 'react';
import { AlertTriangle, BellRing, CalendarDays, CheckCircle2, ShieldCheck, UsersRound, type LucideIcon } from 'lucide-react';
import type { NotificationItem } from '@/types/portal';
import { cn } from '@/lib/core/utils';

/** One icon and tone per kind, so a glance says what a notification is about. */
export const NOTIFICATION_KIND: Record<NotificationItem['type'], { icon: LucideIcon; tone: string }> = {
  EVENT: { icon: CalendarDays, tone: 'bg-brand/12 text-brand' },
  SUCCESS: { icon: CheckCircle2, tone: 'bg-brand/12 text-brand' },
  WARNING: { icon: AlertTriangle, tone: 'bg-signal-warn/15 text-signal-warn' },
  ROLE_CHANGE: { icon: ShieldCheck, tone: 'bg-accent/15 text-accent' },
  TEAM_INVITE: { icon: UsersRound, tone: 'bg-accent/15 text-accent' },
  INFO: { icon: BellRing, tone: 'bg-surface-sunken text-ink-muted' },
};

/** "Just now", "5 min ago", "3 h ago", "Yesterday", "12 Dec" */
export function whenAgo(iso: string, now = Date.now()): string {
  const t = new Date(iso).getTime();
  if (!Number.isFinite(t)) return '';
  const mins = Math.round((now - t) / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  if (hours < 48) return 'Yesterday';
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' }).format(new Date(t));
}

/**
 * A notification as one quiet row: kind icon, title, two lines of message,
 * when; unread ones are bold with a dot. The whole row is the button
 * (opening marks it read and goes where it points).
 *
 * Radii: rows sit 8px inside their list, so 8px; icon tiles 8px.
 */
export const NotificationRow: React.FC<{ item: NotificationItem; onOpen: (n: NotificationItem) => void; lines?: 2 | 3 }> = ({
  item,
  onOpen,
  lines = 2,
}) => {
  const { icon: Icon, tone } = NOTIFICATION_KIND[item.type] ?? NOTIFICATION_KIND.INFO;
  return (
    <button
      type="button"
      onClick={() => onOpen(item)}
      className="flex w-full items-start gap-3 rounded-[8px] px-2 py-3 text-left transition-colors hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
    >
      <span className={cn('mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-[8px]', tone)}>
        <Icon className="h-[18px] w-[18px]" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2">
          <span className={cn('min-w-0 flex-1 truncate text-[0.875rem] text-ink', item.read ? 'font-medium' : 'font-bold')}>{item.title}</span>
          <time dateTime={item.createdAt} className="shrink-0 text-[0.75rem] text-ink-faint nums">
            {whenAgo(item.createdAt)}
          </time>
        </span>
        <span className={cn('mt-0.5 block text-[0.8125rem] leading-snug text-ink-muted', lines === 2 ? 'clamp-2' : 'clamp-3')}>{item.message}</span>
      </span>
      <span className={cn('mt-2 h-2 w-2 shrink-0 rounded-full', item.read ? 'bg-transparent' : 'bg-accent')} aria-hidden />
      {!item.read && <span className="sr-only">Unread</span>}
    </button>
  );
};

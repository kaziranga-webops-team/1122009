'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BellOff } from 'lucide-react';
import { useNotifications } from '@/context/NotificationContext';
import type { NotificationItem } from '@/types/portal';
import { cn } from '@/lib/core/utils';
import { NotificationRow } from './NotificationRow';

type Show = 'all' | 'unread';

/** Today, Yesterday, This week, Earlier: how people remember when something came. */
function dayGroup(iso: string, now = new Date()): string {
  const d = new Date(iso);
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((start(now) - start(d)) / 86400000);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return 'This week';
  return 'Earlier';
}

/**
 * Every notification, newest first, grouped by when it came. Two choices
 * only (All, Unread): search and category filters were dropped; nobody has
 * enough notifications to need them, and they read like software.
 *
 * Radii: group cards 16px, rows 8px inside 8px padding.
 */
export const NotificationsPage: React.FC = () => {
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const [show, setShow] = useState<Show>('all');
  const router = useRouter();

  const groups = useMemo(() => {
    const list = show === 'unread' ? notifications.filter((n) => !n.read) : notifications;
    const map = new Map<string, NotificationItem[]>();
    for (const n of list) {
      const g = dayGroup(n.createdAt);
      map.set(g, [...(map.get(g) ?? []), n]);
    }
    return [...map.entries()];
  }, [notifications, show]);

  const open = (n: NotificationItem) => {
    if (!n.read) void markAsRead(n.id);
    if (n.linkUrl) router.push(n.linkUrl);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-title-lg font-extrabold text-ink">Notifications</h1>
          <p className="mt-1 text-[0.875rem] text-ink-muted nums">
            {unreadCount ? `${unreadCount} unread` : 'You have read everything.'}
          </p>
        </div>
        {unreadCount > 0 && (
          <button type="button" onClick={() => void markAllAsRead()} className="h-11 rounded-[8px] px-3 text-[0.875rem] font-semibold text-brand hover:bg-surface-sunken">
            Mark all as read
          </button>
        )}
      </div>

      <div role="tablist" aria-label="Show" className="inline-flex rounded-[12px] border border-hairline bg-surface-sunken p-1">
        {(['all', 'unread'] as Show[]).map((s) => (
          <button
            key={s}
            role="tab"
            type="button"
            aria-selected={show === s}
            onClick={() => setShow(s)}
            className={cn(
              'h-9 rounded-[8px] px-4 text-[0.875rem] font-semibold transition-colors',
              show === s ? 'bg-surface-raised text-ink shadow-e-1' : 'text-ink-muted hover:text-ink'
            )}
          >
            {s === 'all' ? 'All' : `Unread${unreadCount ? ` (${unreadCount})` : ''}`}
          </button>
        ))}
      </div>

      {groups.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-[16px] border border-hairline bg-surface-raised px-6 py-12 text-center">
          <span className="grid h-11 w-11 place-items-center rounded-[12px] bg-surface-sunken text-ink-faint">
            <BellOff className="h-5 w-5" aria-hidden />
          </span>
          <p className="text-[0.9375rem] font-semibold text-ink">{show === 'unread' ? 'Nothing unread' : 'No notifications yet'}</p>
          <p className="text-[0.8125rem] text-ink-muted">News about your events, teams and the house shows up here.</p>
        </div>
      ) : (
        groups.map(([label, items]) => (
          <section key={label} aria-labelledby={`n-${label}`} className="space-y-2">
            <h2 id={`n-${label}`} className="px-1 text-[0.875rem] font-semibold text-ink-muted">
              {label}
            </h2>
            <ul className="divide-y divide-hairline rounded-[16px] border border-hairline bg-surface-raised p-2">
              {items.map((n) => (
                <li key={n.id}>
                  <NotificationRow item={n} onOpen={open} lines={3} />
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
};

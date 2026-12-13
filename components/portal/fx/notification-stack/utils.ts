import type { NotificationItem } from '@/types/portal';
import type { FxTone } from '@/components/portal/fx/shared';
import type { StackNotice } from './types';

export function toneForNotificationType(type: NotificationItem['type']): FxTone {
  switch (type) {
    case 'SUCCESS':
      return 'success';
    case 'WARNING':
      return 'warning';
    default:
      return 'info';
  }
}

const TYPE_LABEL: Record<NotificationItem['type'], string> = {
  INFO: 'Notice',
  SUCCESS: 'Good news',
  WARNING: 'Heads up',
  EVENT: 'Event',
  ROLE_CHANGE: 'Role change',
  TEAM_INVITE: 'Team invite',
};

export function relativeTime(time?: string | Date): string | undefined {
  if (!time) return undefined;
  const d = typeof time === 'string' ? new Date(time) : time;
  if (Number.isNaN(d.getTime())) return typeof time === 'string' ? time : undefined;
  const s = Math.round((Date.now() - d.getTime()) / 1000);
  if (s < 45) return 'now';
  if (s < 3600) return `${Math.round(s / 60)}m`;
  if (s < 86400) return `${Math.round(s / 3600)}h`;
  if (s < 86400 * 7) return `${Math.round(s / 86400)}d`;
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

export function noticeFromNotification(n: NotificationItem): StackNotice {
  return {
    id: n.id,
    title: n.title,
    description: n.message,
    tone: toneForNotificationType(n.type),
    label: TYPE_LABEL[n.type] ?? 'Notice',
    time: n.createdAt,
    unread: !n.read,
  };
}

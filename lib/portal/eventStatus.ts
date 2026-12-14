import type { EventStatus } from '@/types/portal';

/**
 * An event's status in the words a member would use. The stored values
 * (DRAFT, PUBLISHED…) are the system's words and never appear on screen.
 */
export const EVENT_STATUS_LABELS: Record<EventStatus, string> = {
  DRAFT: 'Draft (hidden)',
  PUBLISHED: 'Open for registration',
  CLOSED: 'Registration closed',
  COMPLETED: 'Finished',
};

export const EVENT_STATUSES: EventStatus[] = ['DRAFT', 'PUBLISHED', 'CLOSED', 'COMPLETED'];

export const eventStatusLabel = (s: string): string => EVENT_STATUS_LABELS[s as EventStatus] ?? s;

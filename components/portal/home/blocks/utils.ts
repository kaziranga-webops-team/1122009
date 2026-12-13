// The home page's building blocks, one per file in this folder. Each one
// answers a single question for the person looking at it: what's next for me,
// where can I go, what needs my attention, what's happening in the house.

import { DEFAULT_MAIN_EVENT_ID } from '@/lib/portal/firebase/paths';
import type { EventItem } from '@/types/portal';

export const eventHref = (e: Pick<EventItem, 'id' | 'slug' | 'mainEventId'>) =>
  `/dashboard/events/${e.mainEventId || DEFAULT_MAIN_EVENT_ID}/subevents/${e.slug || e.id}`;

export const dayFmt = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
export const timeFmt = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' });

/** "Today", "Tomorrow", "In 5 days" — or the date once it is more than a week out. */
export function whenLabel(iso: string, now = Date.now()): string {
  const t = new Date(iso).getTime();
  if (!Number.isFinite(t)) return '';
  const days = Math.floor((new Date(iso).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / 86400000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days > 1 && days <= 7) return `In ${days} days`;
  return dayFmt.format(new Date(t));
}

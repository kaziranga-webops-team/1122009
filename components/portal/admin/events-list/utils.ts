import type { EventItem, MainEvent } from '@/types/portal';
import type { EventGroupBucket } from './types';

/** Events matching the status filter and the search (title, description or venue). */
export function filterEvents(events: EventItem[], selectedStatus: string, searchQuery: string): EventItem[] {
  return events.filter((e) => {
    if (selectedStatus !== 'ALL' && e.status !== selectedStatus) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const match =
        e.name.toLowerCase().includes(q) ||
        (e.description && e.description.toLowerCase().includes(q)) ||
        (e.venue && e.venue.toLowerCase().includes(q));
      if (!match) return false;
    }
    return true;
  });
}

/** Sub-events bucketed under their festival, plus a trailing orphan bucket. */
export function groupEvents(
  mainEvents: MainEvent[],
  filteredEvents: EventItem[],
  selectedMainEventId: string
): EventGroupBucket[] {
  const groups = mainEvents
    .slice()
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .filter((m) => selectedMainEventId === 'ALL' || m.id === selectedMainEventId)
    .map((main) => ({
      id: main.id,
      label: main.name,
      items: filteredEvents
        .filter((e) => e.mainEventId === main.id)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    }))
    .filter((g) => g.items.length > 0);

  const orphaned = filteredEvents.filter((e) => !mainEvents.some((m) => m.id === e.mainEventId));
  if (orphaned.length > 0 && selectedMainEventId === 'ALL') {
    groups.push({ id: '__other', label: 'Other events', items: orphaned });
  }

  return groups;
}

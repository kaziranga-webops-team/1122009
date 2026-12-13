import type { EventItem } from '@/types/portal';

/** Organiser's display order first (unset goes last), then by start time. */
export const sortEventsByOrder = (evts: EventItem[]) => {
  return [...evts].sort((a, b) => {
    const orderA = a.displayOrder && Number(a.displayOrder) > 0 ? Number(a.displayOrder) : 9999;
    const orderB = b.displayOrder && Number(b.displayOrder) > 0 ? Number(b.displayOrder) : 9999;
    if (orderA !== orderB) return orderA - orderB;
    return new Date(a.startDateTime).getTime() - new Date(b.startDateTime).getTime();
  });
};

interface ActivityFilters {
  searchQuery: string;
  activeCategory: string;
  activeTiming: string;
}

/** The activities that match the search, category and status filters. */
export function filterActivities(
  subEvents: EventItem[],
  { searchQuery, activeCategory, activeTiming }: ActivityFilters
): EventItem[] {
  return subEvents.filter((evt) => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matches =
        evt.name.toLowerCase().includes(q) ||
        (evt.description && evt.description.toLowerCase().includes(q)) ||
        (evt.venue && evt.venue.toLowerCase().includes(q));
      if (!matches) return false;
    }

    if (activeCategory !== 'All') {
      const cats = Array.isArray(evt.category) ? evt.category : [evt.category || ''];
      const mainCats = ['technical', 'cultural', 'sports'];

      if (activeCategory === 'Other') {
        const hasOtherCat = cats.some(
          (c) => c && typeof c === 'string' && !mainCats.some((m) => c.toLowerCase().includes(m))
        );
        const hasNoCat = cats.length === 0 || (cats.length === 1 && !cats[0]);
        if (!hasOtherCat && !hasNoCat) return false;
      } else {
        const active = activeCategory.toLowerCase();
        if (
          !cats.some(
            (c) =>
              c &&
              typeof c === 'string' &&
              (c.toLowerCase() === active || c.toLowerCase().includes(active))
          )
        ) {
          return false;
        }
      }
    }

    if (activeTiming !== 'All') {
      const now = Date.now();
      const start = new Date(evt.startDateTime).getTime();
      const end = new Date(evt.endDateTime || evt.startDateTime).getTime();
      const regDeadline = new Date(evt.registrationDeadline).getTime();
      const regEnd = evt.registrationEndDateTime
        ? new Date(evt.registrationEndDateTime).getTime()
        : regDeadline;

      const isRegOpen = now < regEnd && evt.status === 'PUBLISHED';
      const isOngoing = now >= start && now <= end;
      const isEnded = now > end;

      if (activeTiming === 'Registrations Open' && !isRegOpen) return false;
      if (activeTiming === 'Ongoing' && !isOngoing) return false;
      if (activeTiming === 'Ended' && !isEnded) return false;
    }

    return true;
  });
}

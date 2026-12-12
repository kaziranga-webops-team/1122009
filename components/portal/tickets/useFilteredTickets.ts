'use client';

import { useMemo } from 'react';
import { Registration, MainEvent, EventItem } from '@/types/portal';
import type { TicketStatusFilter } from './types';

interface TicketFilterInput {
  registrations: Registration[];
  mainEvents: MainEvent[];
  eventsMap: Record<string, EventItem>;
  searchQuery: string;
  statusFilter: TicketStatusFilter;
  festivalFilter: string;
}

/** The member's live registrations after search and filters, grouped and in date order. */
export function useFilteredTickets({
  registrations,
  mainEvents,
  eventsMap,
  searchQuery,
  statusFilter,
  festivalFilter,
}: TicketFilterInput) {
  const activeRegistrations = registrations.filter((r) => r.status !== 'CANCELLED');

  const filteredRegistrations = useMemo(() => {
    return activeRegistrations.filter((r) => {
      if (festivalFilter !== 'ALL' && r.mainEventId !== festivalFilter) return false;
      if (statusFilter === 'CONFIRMED' && r.status !== 'CONFIRMED') return false;
      if (statusFilter === 'PENDING' && r.status === 'CONFIRMED') return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const inEvent = r.eventTitle?.toLowerCase().includes(q);
        const inTeam = r.teamName?.toLowerCase().includes(q);
        const evtCat = eventsMap[r.eventId]?.category;
        const inCategory = Array.isArray(evtCat)
          ? evtCat.some((c) => c.toLowerCase().includes(q))
          : typeof evtCat === 'string'
            ? evtCat.toLowerCase().includes(q)
            : false;
        if (!inEvent && !inTeam && !inCategory) return false;
      }
      return true;
    });
  }, [activeRegistrations, eventsMap, festivalFilter, statusFilter, searchQuery]);

  const hasActiveFilters =
    festivalFilter !== 'ALL' || statusFilter !== 'ALL' || Boolean(searchQuery.trim());

  /**
   * Registrations bucketed under their parent festival, newest festival first,
   * with anything orphaned collected into a trailing group.
   */
  const groups = mainEvents
    .slice()
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .filter((m) => festivalFilter === 'ALL' || m.id === festivalFilter)
    .map((main) => ({
      id: main.id,
      label: main.name,
      items: filteredRegistrations.filter((r) => r.mainEventId === main.id),
    }))
    .filter((g) => g.items.length > 0);

  const orphaned = filteredRegistrations.filter(
    (r) => !mainEvents.some((m) => m.id === r.mainEventId)
  );
  if (orphaned.length > 0 && festivalFilter === 'ALL') {
    groups.push({ id: '__other', label: 'Other events', items: orphaned });
  }

  const chronologicalRegs = useMemo(() => {
    return [...filteredRegistrations].sort((a, b) => {
      const dateA = eventsMap[a.eventId]?.startDateTime || a.createdAt;
      const dateB = eventsMap[b.eventId]?.startDateTime || b.createdAt;
      return new Date(dateA).getTime() - new Date(dateB).getTime();
    });
  }, [filteredRegistrations, eventsMap]);

  const confirmedCount = activeRegistrations.filter((r) => r.status === 'CONFIRMED').length;
  const pendingCount = activeRegistrations.length - confirmedCount;

  return {
    activeRegistrations,
    filteredRegistrations,
    hasActiveFilters,
    groups,
    chronologicalRegs,
    confirmedCount,
    pendingCount,
  };
}

'use client';

import { useState, useMemo } from 'react';
import type { EventItem } from '@/types/portal';

/** Search, category and status filters for a festival's activities, with a count for each option. */
export function useActivityFilters(subEvents: EventItem[]) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [activeTiming, setActiveTiming] = useState<string>('All');

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {
      All: subEvents.length,
      Technical: 0,
      Cultural: 0,
      Sports: 0,
      Other: 0,
    };
    const mainCats = ['technical', 'cultural', 'sports'];
    subEvents.forEach((evt) => {
      const cats = Array.isArray(evt.category) ? evt.category : [evt.category || ''];
      let isOther = false;
      cats.forEach((c) => {
        if (c && typeof c === 'string') {
          const cl = c.toLowerCase();
          if (cl.includes('technical')) counts.Technical++;
          if (cl.includes('cultural')) counts.Cultural++;
          if (cl.includes('sports')) counts.Sports++;
          if (!mainCats.some((m) => cl.includes(m))) isOther = true;
        }
      });
      if (cats.length === 0 || (cats.length === 1 && !cats[0]) || isOther) {
        counts.Other++;
      }
    });
    return counts;
  }, [subEvents]);

  const timingCounts = useMemo<Record<string, number>>(() => {
    const now = Date.now();
    return {
      All: subEvents.length,
      'Registrations Open': subEvents.filter((evt) => {
        const regEnd = evt.registrationEndDateTime
          ? new Date(evt.registrationEndDateTime).getTime()
          : new Date(evt.registrationDeadline).getTime();
        return now < regEnd && evt.status === 'PUBLISHED';
      }).length,
      Ongoing: subEvents.filter((evt) => {
        const start = new Date(evt.startDateTime).getTime();
        const end = new Date(evt.endDateTime || evt.startDateTime).getTime();
        return now >= start && now <= end;
      }).length,
      Ended: subEvents.filter((evt) => {
        const end = new Date(evt.endDateTime || evt.startDateTime).getTime();
        return now > end;
      }).length,
    };
  }, [subEvents]);

  return {
    searchQuery,
    setSearchQuery,
    activeCategory,
    setActiveCategory,
    activeTiming,
    setActiveTiming,
    categoryCounts,
    timingCounts,
  };
}

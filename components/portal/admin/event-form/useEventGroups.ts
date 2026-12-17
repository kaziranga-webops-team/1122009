'use client';

import { useEffect } from 'react';
import { EventItem, MainEvent } from '@/types/portal';
import { isMockMode } from '@/lib/core/mode';
import type { EventFormState } from './useEventFormState';
import { listMainEvents } from '@/lib/portal/db/events';
import { DEFAULT_TENURE_ID } from '@/lib/portal/tenure';
import { NO_FESTIVAL_ID } from '@/lib/portal/festivals';

// Loads the festivals for the picker; a new event starts as a single event (no festival).
export function useEventGroups(form: EventFormState, initialData?: Partial<EventItem>) {
  const { setEventGroups, setMainEventId } = form;

  useEffect(() => {
    const fetchGroups = async () => {
      if (isMockMode) {
        // Mock fallback if getEventGroups isn't in mockStore
        const mockGroups: MainEvent[] = [
          {
            id: 'communityDayAug26',
            tenureId: '2026-2027',
            name: "Community Day Aug'26",
            description: '',
            status: 'PUBLISHED',
            createdAt: new Date(Date.now() - 5 * 86400000).toISOString(),
            updatedAt: '',
          },
          {
            id: 'techFest26',
            tenureId: '2026-2027',
            name: 'Tech Fest 2026',
            description: '',
            status: 'PUBLISHED',
            createdAt: new Date(Date.now() - 10 * 86400000).toISOString(),
            updatedAt: '',
          },
          {
            id: 'sportsMeet26',
            tenureId: '2026-2027',
            name: 'Annual Sports Meet',
            description: '',
            status: 'PUBLISHED',
            createdAt: new Date(Date.now() - 20 * 86400000).toISOString(),
            updatedAt: '',
          },
        ];
        const sorted = [...mockGroups].sort((a, b) => {
          const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          return timeB - timeA;
        });
        setEventGroups(sorted);
        if (!initialData?.mainEventId) setMainEventId(NO_FESTIVAL_ID);
      } else {
        try {
          const groups: MainEvent[] = await listMainEvents(DEFAULT_TENURE_ID);

          // Sort descending: latest one at top, oldest one at bottom
          const sorted = groups.sort((a, b) => {
            const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
            const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
            if (timeB !== timeA) return timeB - timeA;
            return b.id.localeCompare(a.id);
          });

          setEventGroups(sorted);
          if (!initialData?.mainEventId) setMainEventId(NO_FESTIVAL_ID);
        } catch (err) {
          console.error('Error fetching event groups', err);
        }
      }
    };
    fetchGroups();
  }, [initialData]);
}

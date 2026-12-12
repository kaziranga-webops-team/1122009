'use client';

import { useEffect } from 'react';
import { getDocs } from 'firebase/firestore';
import { EventItem, MainEvent } from '@/types/portal';
import { isMockMode } from '@/lib/core/firebase';
import { getMainEventsCollectionRef, DEFAULT_TENURE_ID } from '@/lib/portal/firebase/paths';
import type { EventFormState } from './useEventFormState';

// Loads the parent events for the picker; a new event starts on the newest one.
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
        if (!initialData?.mainEventId && sorted.length > 0) {
          setMainEventId(sorted[0].id);
        }
      } else {
        try {
          const snap = await getDocs(getMainEventsCollectionRef(DEFAULT_TENURE_ID));
          const groups: MainEvent[] = [];
          snap.forEach((d) => groups.push({ id: d.id, ...d.data() } as MainEvent));

          // Sort descending: latest one at top, oldest one at bottom
          const sorted = groups.sort((a, b) => {
            const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
            const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
            if (timeB !== timeA) return timeB - timeA;
            return b.id.localeCompare(a.id);
          });

          setEventGroups(sorted);
          if (sorted.length > 0 && !initialData?.mainEventId) {
            setMainEventId(sorted[0].id);
          }
        } catch (err) {
          console.error('Error fetching event groups', err);
        }
      }
    };
    fetchGroups();
  }, [initialData]);
}

'use client';

import { useEffect } from 'react';
import { getDocs, query } from 'firebase/firestore';
import { EventItem } from '@/types/portal';
import { isMockMode } from '@/lib/core/firebase';
import { mockStore } from '@/lib/portal/firebase/mockStore';
import { getEventsCollectionRef, DEFAULT_TENURE_ID } from '@/lib/portal/firebase/paths';
import { slugify } from './utils';
import type { EventFormState } from './useEventFormState';

// Fills the slug from the title and picks the first free display position.
export function useAutoFields(form: EventFormState, initialData?: Partial<EventItem>) {
  const { name, setSlug, mainEventId, setDisplayOrder } = form;

  useEffect(() => {
    if (!initialData?.slug) {
      setSlug(slugify(name));
    }
  }, [name, initialData]);

  // Calculate default display order
  useEffect(() => {
    let isMounted = true;
    const calculateSmallestOrder = async () => {
      // Only auto-calculate for new events
      if (initialData?.id) return;

      const currentGroupId = mainEventId || 'communityDayAug26';
      let orders: number[] = [];

      if (isMockMode) {
        const allEvents = mockStore.getEvents();
        orders = allEvents
          .filter(
            (e) =>
              e.mainEventId === currentGroupId ||
              (!e.mainEventId && currentGroupId === 'communityDayAug26'),
          )
          .map((e) => Number(e.displayOrder) || 1);
      } else {
        try {
          const q = query(getEventsCollectionRef(DEFAULT_TENURE_ID, currentGroupId));
          const snap = await getDocs(q);
          orders = snap.docs.map((d) => Number(d.data().displayOrder) || 1);
        } catch (err) {
          console.error(err);
        }
      }

      if (isMounted) {
        let nextRank = 1;
        const taken = new Set(orders);
        while (taken.has(nextRank)) {
          nextRank++;
        }
        setDisplayOrder(String(nextRank));
      }
    };
    calculateSmallestOrder();
    return () => {
      isMounted = false;
    };
  }, [mainEventId, initialData?.id]);
}

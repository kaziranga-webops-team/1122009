'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import type { EventItem, MainEvent, UserProfile } from '@/types/portal';
import { isMockMode } from '@/lib/core/firebase';
import { mockStore } from '@/lib/portal/firebase/mockStore';
import { getDocs } from 'firebase/firestore';
import { organiserCommunities, organiserEventsQuery } from '@/lib/portal/organiser';
import { INITIAL_EVENT_GROUPS } from '@/lib/portal/firebase/mockData';
import { getMainEventsCollectionRef, DEFAULT_TENURE_ID } from '@/lib/portal/firebase/paths';

/**
 * The events this organiser can manage and the festivals they sit under,
 * newest first. Members who wander in are sent back to their dashboard.
 */
export function useAdminEvents(user: UserProfile | null) {
  const router = useRouter();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [mainEvents, setMainEvents] = useState<MainEvent[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchEvents = async () => {
    setLoading(true);
    if (isMockMode) {
      // Demo mode keeps the live limits: a community head sees only their
      // communities' events, grouped under the demo festivals.
      const scope = organiserCommunities(user);
      setEvents(mockStore.getEvents().filter((e) => scope === null || (e.communitySlug && scope.includes(e.communitySlug))));
      setMainEvents(
        INITIAL_EVENT_GROUPS.map((g) => ({ id: g.id, name: g.name, tenureId: DEFAULT_TENURE_ID, description: g.description || '', status: 'PUBLISHED', createdAt: g.createdAt, updatedAt: g.updatedAt }) as MainEvent)
      );
      setLoading(false);
    } else {
      try {
        const eventsQuery = organiserEventsQuery(user);
        const items: EventItem[] = [];
        const snap = eventsQuery ? await getDocs(eventsQuery) : null;
        snap?.forEach((d) => {
          if (d.ref.path.includes('tenures/')) {
            items.push({ id: d.id, ...d.data() } as EventItem);
          }
        });

        const mainSnap = await getDocs(getMainEventsCollectionRef(DEFAULT_TENURE_ID));
        const mainItems: MainEvent[] = [];
        mainSnap.forEach((d) => mainItems.push({ id: d.id, ...d.data() } as MainEvent));

        items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setEvents(items);
        mainItems.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setMainEvents(mainItems);
      } catch (err) {
        console.error('Error fetching admin events:', err);
      } finally {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    if (user && user.role === 'USER') {
      router.replace('/dashboard');
      return;
    }
    fetchEvents();
  }, [user, router]);

  return { events, mainEvents, loading, fetchEvents };
}

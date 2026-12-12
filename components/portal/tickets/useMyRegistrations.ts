'use client';

import { useState, useEffect } from 'react';
import { Registration, MainEvent, EventItem, UserProfile } from '@/types/portal';
import { isMockMode } from '@/lib/core/firebase';
import { mockStore } from '@/lib/portal/firebase/mockStore';
import { query, where, getDocs } from 'firebase/firestore';
import { readPageCache, writePageCache } from '@/lib/portal/pageCache';
import { getListableEventDocs } from '@/lib/portal/listableEvents';
import { getAllRegistrationsGroupRef, getMainEventsCollectionRef, DEFAULT_TENURE_ID } from '@/lib/portal/firebase/paths';

/** The member's registrations, with the events and festivals they belong to. */
export function useMyRegistrations(user: UserProfile | null) {
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [mainEvents, setMainEvents] = useState<MainEvent[]>([]);
  const [eventsMap, setEventsMap] = useState<Record<string, EventItem>>({});
  const [loading, setLoading] = useState(true);

  const fetchMyRegs = async () => {
    if (!user) return;
    // Back on this page: the last copy at once, then a fresh one quietly.
    const key = `myregs:${user.uid}`;
    const cached = readPageCache<{ regs: Registration[]; eventsMap: Record<string, EventItem>; mainEvents: MainEvent[] }>(key);
    if (cached) {
      setRegistrations(cached.regs);
      setEventsMap(cached.eventsMap);
      setMainEvents(cached.mainEvents);
      setLoading(false);
    } else setLoading(true);

    if (isMockMode) {
      const userRegs = mockStore.getRegistrationsForUser(user.uid);
      const mockEvents = mockStore.getEvents();
      const map: Record<string, EventItem> = {};
      mockEvents.forEach(e => { map[e.id] = e; });
      setEventsMap(map);
      setRegistrations(userRegs);
      setMainEvents([{ id: 'communityDayAug26', name: 'Community Day', tenureId: '2026-2027', description: '', status: 'PUBLISHED', createdAt: '', updatedAt: '' }]);
      setLoading(false);
    } else {
      try {
        // All three asked for at once, not one after another.
        const q = query(getAllRegistrationsGroupRef(), where('userId', '==', user.uid));
        const [snap, eventsSnap, mainSnap] = await Promise.all([
          getDocs(q),
          getListableEventDocs(user.role),
          getDocs(getMainEventsCollectionRef(DEFAULT_TENURE_ID)),
        ]);
        const items: Registration[] = [];
        snap.forEach((doc) => {
          if (doc.ref.path.includes('tenures/')) {
            const data = doc.data();
            items.push({ 
              id: doc.id, 
              ...data,
              nameSnapshot: data.nameSnapshot || data.name || '',
              emailSnapshot: data.emailSnapshot || data.email || '',
              phoneSnapshot: data.phoneSnapshot || data.phone || '',
              regionSnapshot: data.regionSnapshot || data.region || '',
              levelSnapshot: data.levelSnapshot || data.level || '',
              programmeSnapshot: data.programmeSnapshot || data.programme || ''
            } as Registration);
          }
        });

        // Events, for submission details
        const eMap: Record<string, EventItem> = {};
        eventsSnap.forEach((doc) => {
          eMap[doc.id] = { id: doc.id, ...doc.data() } as EventItem;
        });
        setEventsMap(eMap);

        const mainList: MainEvent[] = [];
        mainSnap.forEach((d) => mainList.push({ id: d.id, ...d.data() } as MainEvent));

        setRegistrations(items);
        setMainEvents(mainList);
        writePageCache(key, { regs: items, eventsMap: eMap, mainEvents: mainList });
      } catch (err) {
        console.error('Error fetching registrations:', err);
      } finally {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    fetchMyRegs();
  }, [user]);

  return { registrations, mainEvents, eventsMap, loading, fetchMyRegs };
}

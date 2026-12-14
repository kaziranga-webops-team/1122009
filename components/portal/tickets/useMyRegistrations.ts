'use client';

import { useState, useEffect } from 'react';
import { Registration, MainEvent, EventItem, UserProfile } from '@/types/portal';
import { isMockMode } from '@/lib/core/mode';
import { mockStore } from '@/lib/portal/firebase/mockStore';
import { readPageCache, writePageCache } from '@/lib/portal/pageCache';
import { getListableEvents } from '@/lib/portal/listableEvents';
import { listRegistrations } from '@/lib/portal/db/registrations';
import { listMainEvents } from '@/lib/portal/db/events';
import { DEFAULT_TENURE_ID } from '@/lib/portal/tenure';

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
        const [items, events, mainList] = await Promise.all([
          listRegistrations({ userId: user.uid }),
          getListableEvents(user.role),
          listMainEvents(DEFAULT_TENURE_ID),
        ]);

        // Events, for submission details
        const eMap: Record<string, EventItem> = {};
        events.forEach((e) => {
          eMap[e.id] = e;
        });
        setEventsMap(eMap);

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

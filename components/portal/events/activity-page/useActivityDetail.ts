'use client';

import { useState, useEffect } from 'react';
import { getListableEvents } from '@/lib/portal/listableEvents';
import type { EventItem, Registration, UserProfile } from '@/types/portal';
import { isMockMode } from '@/lib/core/mode';
import { findEvent } from '@/lib/portal/db/events';
import { listRegistrations } from '@/lib/portal/db/registrations';
import { mockStore } from '@/lib/portal/firebase/mockStore';

interface UseActivityDetailArgs {
  groupId: string;
  subEventId: string;
  user: UserProfile | null;
  authLoading: boolean;
}

/**
 * Loads one activity (by id or slug, wherever it lives) and the member's
 * confirmed registration for it, once sign-in has settled.
 */
export function useActivityDetail({ groupId, subEventId, user, authLoading }: UseActivityDetailArgs) {
  const [event, setEvent] = useState<EventItem | null>(null);
  const [isRegistered, setIsRegistered] = useState(false);
  const [myRegistration, setMyRegistration] = useState<Registration | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchDetail = async () => {
    setLoading((was) => was && !event);
    if (isMockMode) {
      const allEvents = mockStore.getEvents();
      const evData = allEvents.find(e => e.id === subEventId || e.slug === subEventId) || null;
      setEvent(evData);

      if (user && evData) {
        const regs = mockStore.getRegistrationsForUser(user.uid);
        const myReg = regs.find(r => (r.eventId === evData.id || r.eventId === subEventId) && r.status === 'CONFIRMED');
        setIsRegistered(!!myReg);
        setMyRegistration(myReg || null);
      }

      setLoading(false);
    } else {
      try {
        // By id or by URL slug under this festival; failing that (an old
        // link, or the event was moved), by id or slug anywhere.
        let evData: EventItem | null = await findEvent(groupId, subEventId);
        if (!evData) {
          const all = await getListableEvents(user?.role);
          evData = all.find((e) => e.id === subEventId || e.slug === subEventId) ?? null;
        }

        setEvent(evData);

        if (user && evData) {
          const mine = await listRegistrations({ userId: user.uid, eventId: evData.id, status: 'CONFIRMED' });
          setIsRegistered(mine.length > 0);
          setMyRegistration(mine[0] ?? null);
        }
      } catch (err) {
        console.error('Error fetching event details:', err);
      } finally {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    if (authLoading) return;
    fetchDetail();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subEventId, groupId, user, authLoading]);

  return { event, isRegistered, myRegistration, loading, fetchDetail };
}

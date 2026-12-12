'use client';

import { useState, useEffect } from 'react';
import { getListableEventDocs } from '@/lib/portal/listableEvents';
import type { EventItem, Registration, UserProfile } from '@/types/portal';
import { isMockMode } from '@/lib/core/firebase';
import { getDoc, getDocs, query, where } from 'firebase/firestore';
import { getEventRef, getEventsCollectionRef, getRegistrationsCollectionRef, DEFAULT_TENURE_ID } from '@/lib/portal/firebase/paths';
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
        let evData: EventItem | null = null;

        // 1. Try finding directly by Document ID
        const docRef = getEventRef(DEFAULT_TENURE_ID, groupId, subEventId);
        const snap = await getDoc(docRef);
        if (snap.exists()) {
          evData = { id: snap.id, ...(snap.data() as any) } as EventItem;
        } else {
          // 2. If not found by doc ID, search by URL slug
          const slugQ = query(
            getEventsCollectionRef(DEFAULT_TENURE_ID, groupId),
            where('slug', '==', subEventId)
          );
          const slugSnap = await getDocs(slugQ);
          if (!slugSnap.empty) {
            evData = { id: slugSnap.docs[0].id, ...(slugSnap.docs[0].data() as any) } as EventItem;
          }
        }

        // 3. Not under this festival (an old link, or the event was moved):
        //    look through every event for the id or slug, and use where it lives.
        let tenureId = DEFAULT_TENURE_ID;
        let mainId = groupId;
        if (!evData) {
          const all = await getListableEventDocs(user?.role);
          const hit = all.find(
            (d) => d.ref.path.startsWith('tenures/') && (d.id === subEventId || d.get('slug') === subEventId)
          );
          if (hit) {
            mainId = hit.ref.parent.parent?.id ?? groupId;
            tenureId = hit.ref.parent.parent?.parent.parent?.id ?? DEFAULT_TENURE_ID;
            evData = { id: hit.id, ...(hit.data() as any), mainEventId: mainId, tenureId } as EventItem;
          }
        }

        setEvent(evData);

        if (user && evData) {
          const regsQ = query(
            getRegistrationsCollectionRef(tenureId, mainId, evData.id),
            where('userId', '==', user.uid),
            where('status', '==', 'CONFIRMED')
          );
          const regsSnap = await getDocs(regsQ);
          if (!regsSnap.empty) {
            setIsRegistered(true);
            setMyRegistration({ id: regsSnap.docs[0].id, ...regsSnap.docs[0].data() } as Registration);
          } else {
            setIsRegistered(false);
            setMyRegistration(null);
          }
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

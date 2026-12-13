'use client';

import { useState, useEffect } from 'react';
import type { EventGroup, EventItem, Registration, UserProfile } from '@/types/portal';
import { isMockMode, db } from '@/lib/core/firebase';
import { getDoc, getDocs, query, where } from 'firebase/firestore';
import { getMainEventRef, getEventsCollectionRef, DEFAULT_TENURE_ID } from '@/lib/portal/firebase/paths';
import { mockStore } from '@/lib/portal/firebase/mockStore';
import { INITIAL_EVENT_GROUPS } from '@/lib/portal/firebase/mockData';
import { sortEventsByOrder } from './utils';

interface UseFestivalDetailArgs {
  groupId: string;
  user: UserProfile | null;
  authLoading: boolean;
}

/**
 * Loads a festival, its activities and the member's registrations, once
 * sign-in has settled.
 */
export function useFestivalDetail({ groupId, user, authLoading }: UseFestivalDetailArgs) {
  const [group, setGroup] = useState<EventGroup | null>(null);
  const [subEvents, setSubEvents] = useState<EventItem[]>([]);
  const [myRegistrations, setMyRegistrations] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  const fetchDetail = async () => {
    setLoading(true);
    setError(null);
    if (isMockMode) {
      const mockGroups = INITIAL_EVENT_GROUPS;
      const groupData = mockGroups.find(g => g.id === groupId) || {
        id: groupId,
        name: groupId === 'communityDayAug26' ? 'Community Days' : 'Event Collection',
        description: 'Browse activities in this collection.',
        coverImageUrl: null,
        status: 'PUBLISHED',
        createdAt: '',
        updatedAt: '',
        createdBy: 'system'
      } as any;
      setGroup(groupData);

      const allEvents = mockStore.getEvents();
      setSubEvents(sortEventsByOrder(allEvents.filter(e => e.mainEventId === groupId)));

      if (user) {
        setMyRegistrations(mockStore.getRegistrationsForUser(user.uid));
      }

      setLoading(false);
    } else {
      try {
        const docRef = getMainEventRef(DEFAULT_TENURE_ID, groupId);
        const snap = await getDoc(docRef);

        let groupData: EventGroup | null = null;

        if (snap.exists()) {
          groupData = { id: snap.id, ...snap.data() } as any;
        } else {
          groupData = {
            id: groupId,
            name: groupId === 'communityDayAug26' ? 'Community Days' : 'Event Collection',
            description: 'Browse activities in this collection.',
            coverImageUrl: null,
            status: 'PUBLISHED',
            createdAt: '',
            updatedAt: '',
            createdBy: 'system'
          };
        }

        setGroup(groupData);

        let subEventsSnap;
        if (user && (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN')) {
          subEventsSnap = await getDocs(getEventsCollectionRef(DEFAULT_TENURE_ID, groupId));
        } else {
          const eventsQ = query(
            getEventsCollectionRef(DEFAULT_TENURE_ID, groupId),
            where('status', 'in', ['PUBLISHED', 'CLOSED', 'COMPLETED'])
          );
          subEventsSnap = await getDocs(eventsQ);
        }

        const subEvList: EventItem[] = [];
        subEventsSnap.forEach((doc) => subEvList.push({ id: doc.id, ...doc.data() } as EventItem));

        setSubEvents(sortEventsByOrder(subEvList));

        // DEBUG TELEMETRY
        try {
          // const allEventsSnap = await getDocs(collection(db, 'events'));
          await fetch('/api/debug', {
            method: 'POST',
            body: JSON.stringify({
              groupId,
              subEventsCount: subEventsSnap.size,
              groupDataExists: snap.exists(),
              allEventGroups: [], // Disabled for now
            })
          });
        } catch (e) {
          console.error("Debug telemetry failed:", e);
        }

        if (user) {
          // Note: The previous logic loaded all registrations for a user globally.
          // We will use a collection group query or just continue with a wide query if needed.
          // Since we might need all registrations for the 'isRegistered' check across events,
          // we should ideally use collectionGroup('registrations').
          const { collectionGroup } = await import('firebase/firestore');
          const regsQ = query(collectionGroup(db, 'registrations'), where('userId', '==', user.uid));
          const regsSnap = await getDocs(regsQ);
          const regList: Registration[] = [];
          regsSnap.forEach((doc) => regList.push({ id: doc.id, ...doc.data() } as Registration));
          setMyRegistrations(regList);
        }
      } catch (err: any) {
        console.error('Error fetching event group details:', err);
        setError(err?.message || 'An unknown error occurred while fetching events.');
      } finally {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    if (authLoading) return;
    fetchDetail();
  }, [groupId, user, authLoading]);

  return { group, subEvents, myRegistrations, loading, error, fetchDetail };
}

'use client';

import { useState, useEffect } from 'react';
import type { EventGroup, EventItem, Registration, UserProfile } from '@/types/portal';
import { isMockMode } from '@/lib/core/mode';
import { getMainEvent, listEvents } from '@/lib/portal/db/events';
import { listRegistrations } from '@/lib/portal/db/registrations';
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
        const main = await getMainEvent(groupId);
        const groupData: EventGroup = main
          ? ({ ...main, coverImageUrl: (main as { coverImageUrl?: string | null }).coverImageUrl ?? null } as unknown as EventGroup)
          : {
              id: groupId,
              name: groupId === 'communityDayAug26' ? 'Community Days' : 'Event Collection',
              description: 'Browse activities in this collection.',
              coverImageUrl: null,
              status: 'PUBLISHED',
              createdAt: '',
              updatedAt: '',
              createdBy: 'system',
            };
        setGroup(groupData);

        const seesDrafts = !!user && (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN');
        setSubEvents(sortEventsByOrder(await listEvents({ mainEventId: groupId, visibleOnly: !seesDrafts })));

        if (user) {
          setMyRegistrations(await listRegistrations({ userId: user.uid }));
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

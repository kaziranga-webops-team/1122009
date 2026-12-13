'use client';

import { useCallback, useEffect, useState } from 'react';
import { getDocs, query, where } from 'firebase/firestore';
import type { EventItem, Registration, UserProfile } from '@/types/portal';
import { isMockMode } from '@/lib/core/firebase';
import { mockStore } from '@/lib/portal/firebase/mockStore';
import { organiserCommunities, organiserEventsQuery } from '@/lib/portal/organiser';
import { DEFAULT_MAIN_EVENT_ID, DEFAULT_TENURE_ID, getRegistrationsCollectionRef } from '@/lib/portal/firebase/paths';

/** Older registrations stored plain fields; the table reads the snapshots. */
function withSnapshots(id: string, data: Record<string, unknown>): Registration {
  const pick = (a: string, b: string) => (data[a] as string) || (data[b] as string) || '';
  return {
    id,
    ...data,
    nameSnapshot: pick('nameSnapshot', 'name'),
    emailSnapshot: pick('emailSnapshot', 'email'),
    phoneSnapshot: pick('phoneSnapshot', 'phone'),
    regionSnapshot: pick('regionSnapshot', 'region'),
    levelSnapshot: pick('levelSnapshot', 'level'),
    programmeSnapshot: pick('programmeSnapshot', 'programme'),
  } as Registration;
}

/**
 * One event and its sign-ups, read the way the security rules allow: a
 * community head's reads carry their communities as a filter (the rules
 * refuse a read they cannot prove is limited to those), everyone else reads
 * the event's registrations directly. Both run at once.
 */
export function useEventHub(eventId: string, user: UserProfile | null) {
  const [event, setEvent] = useState<EventItem | null>(null);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      if (isMockMode) {
        const found = mockStore.getEventById(eventId) || null;
        const scope = organiserCommunities(user);
        const allowed = found && (scope === null || (found.communitySlug && scope.includes(found.communitySlug)));
        setEvent(allowed ? found : null);
        setRegistrations(allowed ? mockStore.getRegistrationsForEvent(eventId) : []);
        return;
      }

      const scoped = organiserEventsQuery(user);
      if (!scoped) return;
      const slugs = organiserCommunities(user);
      const snap = await getDocs(slugs === null ? query(scoped, where('id', '==', eventId)) : scoped);
      const match = snap.docs.find((d) => d.id === eventId || d.data().id === eventId);
      if (!match) {
        setEvent(null);
        return;
      }
      const found = { id: match.id, ...match.data() } as EventItem;
      setEvent(found);

      const ref = getRegistrationsCollectionRef(DEFAULT_TENURE_ID, found.mainEventId || DEFAULT_MAIN_EVENT_ID, match.id);
      const regSnap = await getDocs(slugs === null ? ref : query(ref, where('communitySlug', 'in', slugs.length ? slugs : ['-'])));
      const list = regSnap.docs.map((d) => withSnapshots(d.id, d.data()));
      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setRegistrations(list);
    } catch (err) {
      console.error('Event page: could not load', err);
    } finally {
      setLoading(false);
    }
  }, [eventId, user]);

  useEffect(() => {
    load();
  }, [load]);

  return { event, registrations, loading, reload: load };
}

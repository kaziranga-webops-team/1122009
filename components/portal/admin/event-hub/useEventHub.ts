'use client';

import { useCallback, useEffect, useState } from 'react';
import type { EventItem, Registration, UserProfile } from '@/types/portal';
import { isMockMode } from '@/lib/core/mode';
import { mockStore } from '@/lib/portal/firebase/mockStore';
import { organiserCommunities } from '@/lib/portal/organiser';
import { getEvent } from '@/lib/portal/db/events';
import { listRegistrations } from '@/lib/portal/db/registrations';

/**
 * One event and its sign-ups. A community head (or someone viewing as one)
 * sees only their communities' events; row level security enforces the same.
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

      const slugs = organiserCommunities(user);
      const found = await getEvent(eventId);
      const allowed = found && (slugs === null || (found.communitySlug && slugs.includes(found.communitySlug)));
      if (!allowed) {
        setEvent(null);
        return;
      }
      setEvent(found);

      const list = await listRegistrations({ eventId: found.id, communitySlugs: slugs });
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

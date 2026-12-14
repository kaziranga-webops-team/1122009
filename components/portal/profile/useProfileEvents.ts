'use client';

import { useEffect, useState } from 'react';
import type { EventItem, Registration } from '@/types/portal';
import { isMockMode } from '@/lib/core/mode';
import { mockStore } from '@/lib/portal/firebase/mockStore';
import { getEvent } from '@/lib/portal/db/events';
import { listRegistrations } from '@/lib/portal/db/registrations';

/** The member's registrations, newest first, and the events behind the latest five. */
export function useProfileEvents(uid: string | undefined) {
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [events, setEvents] = useState<Record<string, EventItem>>({});
  const [loadingRegs, setLoadingRegs] = useState(true);

  useEffect(() => {
    if (!uid) return;
    let alive = true;
    (async () => {
      setLoadingRegs(true);
      try {
        if (isMockMode) {
          const map: Record<string, EventItem> = {};
          mockStore.getEvents().forEach((e) => (map[e.id] = e));
          if (alive) {
            setRegistrations(mockStore.getRegistrationsForUser(uid));
            setEvents(map);
          }
          return;
        }
        const regs = await listRegistrations({ userId: uid });
        // Just the events shown; one the member may not see (a draft) drops out.
        const shown = Array.from(new Set(regs.slice(0, 5).map((r) => r.eventId)));
        const found = await Promise.all(shown.map((id) => getEvent(id).catch(() => null)));
        const map: Record<string, EventItem> = {};
        found.forEach((e) => {
          if (e) map[e.id] = e;
        });
        if (alive) {
          setRegistrations(regs);
          setEvents(map);
        }
      } catch (err) {
        console.error('Profile: could not load your events', err);
      } finally {
        if (alive) setLoadingRegs(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [uid]);

  return { registrations, events, loadingRegs };
}

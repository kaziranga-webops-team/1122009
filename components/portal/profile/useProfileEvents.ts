'use client';

import { useEffect, useState } from 'react';
import { query, where, getDoc, getDocs } from 'firebase/firestore';
import type { EventItem, Registration } from '@/types/portal';
import { isMockMode } from '@/lib/core/firebase';
import { mockStore } from '@/lib/portal/firebase/mockStore';
import { getAllRegistrationsGroupRef, getEventRef, DEFAULT_MAIN_EVENT_ID, DEFAULT_TENURE_ID } from '@/lib/portal/firebase/paths';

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
        const regSnap = await getDocs(query(getAllRegistrationsGroupRef(), where('userId', '==', uid)));
        const regs: Registration[] = [];
        regSnap.forEach((d) => {
          if (d.ref.path.includes('tenures/')) regs.push({ id: d.id, ...d.data() } as Registration);
        });
        regs.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
        // Read just the events shown, each by its own path: no index needed,
        // and an event the rules hide (a draft) simply drops out.
        const shown = Array.from(new Map(regs.slice(0, 5).map((r) => [r.eventId, r])).values());
        const snaps = await Promise.all(
          shown.map((r) =>
            getDoc(getEventRef(r.tenureId || DEFAULT_TENURE_ID, r.mainEventId || DEFAULT_MAIN_EVENT_ID, r.eventId)).catch(() => null)
          )
        );
        const map: Record<string, EventItem> = {};
        snaps.forEach((d) => {
          if (d?.exists()) map[d.id] = { id: d.id, ...d.data() } as EventItem;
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

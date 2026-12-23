'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { EventItem, Registration, UserProfile } from '@/types/portal';
import { isMockMode } from '@/lib/core/mode';
import { mockStore } from '@/lib/portal/firebase/mockStore';
import { readPageCache, writePageCache } from '@/lib/portal/pageCache';
import { getEventsByIds } from '@/lib/portal/db/events';
import { listRegistrations } from '@/lib/portal/db/registrations';
import type { MyTicket } from './ticketInfo';

interface Loaded {
  regs: Registration[];
  events: EventItem[];
}

/** Asks only for this member's registrations and the events they are for, never the whole list. */
async function load(uid: string): Promise<Loaded> {
  if (isMockMode) return { regs: mockStore.getRegistrationsForUser(uid), events: mockStore.getEvents() };
  const regs = await listRegistrations({ userId: uid });
  const ids = regs.filter((r) => r.status !== 'CANCELLED').flatMap((r) => [r.eventId, r.subEventId]).filter((id): id is string => Boolean(id));
  return { regs, events: await getEventsByIds(ids) };
}

/** The member's live registrations, each with its event. */
export function useMyRegistrations(user: UserProfile | null) {
  const uid = user?.uid;
  const [data, setData] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState(false);
  const run = useRef(0);

  const reload = useCallback(async () => {
    if (!uid) return;
    const mine = ++run.current;
    // Back on this page: the last copy at once, then a fresh one quietly.
    const key = `mytickets:${uid}`;
    const cached = readPageCache<Loaded>(key);
    if (cached) setData((now) => now ?? cached);
    setFailed(false);
    try {
      const fresh = await load(uid);
      if (mine !== run.current) return;
      setData(fresh);
      writePageCache(key, fresh);
    } catch (err) {
      console.error('Could not load registrations:', err);
      if (mine === run.current) setFailed(true);
    }
  }, [uid]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const tickets = useMemo<MyTicket[]>(() => {
    if (!data) return [];
    const byId = new Map(data.events.map((e) => [e.id, e]));
    return data.regs
      .filter((r) => r.status !== 'CANCELLED')
      .map((reg) => ({ reg, event: (reg.subEventId ? byId.get(reg.subEventId) : undefined) ?? byId.get(reg.eventId) }));
  }, [data]);

  return { tickets, loading: !data && !failed, failed: failed && !data, reload };
}

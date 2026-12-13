'use client';
export const dynamic = 'force-dynamic';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { getDocs, query, where } from 'firebase/firestore';
import { readPageCache, writePageCache } from '@/lib/portal/pageCache';
import { getListableEventDocs } from '@/lib/portal/listableEvents';
import { useAuth } from '@/context/AuthContext';
import type { EventItem, Registration } from '@/types/portal';
import { isMockMode } from '@/lib/firebase';
import { mockStore } from '@/lib/portal/firebase/mockStore';
import { getAllEventsGroupRef, getAllRegistrationsGroupRef } from '@/lib/portal/firebase/paths';
import { canUsePortalAdmin } from '@/lib/portal/permissions';
import { CATEGORIES, categoriesOf, favouriteCategories, rankForYou, type Category } from '@/lib/portal/forYou';
import { EMPTY_FILTERS, EventFilters, isFiltered, type EventFilterState } from '@/components/portal/events/EventFilters';
import { EventCard } from '@/components/portal/events/EventCard';
import { RegistrationModal } from '@/components/portal/events/RegistrationModal';
import { EventCardSkeleton } from '@/components/portal/ui/Skeleton';
import { EmptyState } from '@/components/portal/ui/EmptyState';

const time = (iso?: string | null) => (iso ? new Date(iso).getTime() : NaN);

/**
 * Every event, filtered with one panel (search, when, category, format,
 * solo or team, not joined yet), in three groups: open for sign-ups, coming
 * up, and past. One tap opens an event.
 */
export default function EventsPage() {
  const { user } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [regs, setRegs] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<EventFilterState>(EMPTY_FILTERS);
  const [pastShown, setPastShown] = useState(6);
  const [toRegister, setToRegister] = useState<EventItem | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    // Back on this page: show the last copy at once, then refresh it quietly.
    const key = `events:${user.uid}`;
    const cached = readPageCache<{ events: EventItem[]; regs: Registration[] }>(key);
    if (cached) {
      setEvents(cached.events);
      setRegs(cached.regs);
      setLoading(false);
    } else setLoading(true);
    try {
      if (isMockMode) {
        setEvents(mockStore.getEvents());
        setRegs(mockStore.getRegistrationsForUser(user.uid));
        return;
      }
      const [evSnap, regSnap] = await Promise.all([
        getListableEventDocs(user.role),
        getDocs(query(getAllRegistrationsGroupRef(), where('userId', '==', user.uid))),
      ]);
      const seesDrafts = canUsePortalAdmin(user.role);
      const nextEvents = evSnap
        .filter((d) => d.ref.path.startsWith('tenures/'))
        .map((d) => ({ id: d.id, ...d.data() }) as EventItem)
        .filter((e) => seesDrafts || ['PUBLISHED', 'CLOSED', 'COMPLETED'].includes(e.status));
      const nextRegs = regSnap.docs.filter((d) => d.ref.path.includes('tenures/')).map((d) => ({ id: d.id, ...d.data() }) as Registration);
      setEvents(nextEvents);
      setRegs(nextRegs);
      writePageCache(key, { events: nextEvents, regs: nextRegs });
    } catch (err) {
      console.error('Events: could not load', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  const favourites = useMemo(() => favouriteCategories(regs, events), [regs, events]);
  const registered = useMemo(
    () => new Set(regs.filter((r) => r.status === 'CONFIRMED' || r.status === 'WAITLISTED').map((r) => r.eventId)),
    [regs]
  );

  // Every filter except category, so each category chip can say how many it would show.
  const { groups, categoryCounts } = useMemo(() => {
    const now = Date.now();
    const q = filters.q.trim().toLowerCase();
    const x = filters.extras;
    const ends = (e: EventItem) => time(e.endDateTime) || time(e.startDateTime);
    const isOpen = (e: EventItem) => e.status === 'PUBLISHED' && !(time(e.registrationDeadline) <= now);
    // Completed events count as past even when they carry no dates.
    const isPast = (e: EventItem) => e.status === 'COMPLETED' || ends(e) < now;
    const phase = (e: EventItem) => (isOpen(e) ? 'open' : isPast(e) ? 'past' : 'upcoming');
    const base = events.filter(
      (e) =>
        (!q || e.name.toLowerCase().includes(q) || (e.venue || '').toLowerCase().includes(q)) &&
        (filters.when === 'all' || phase(e) === filters.when) &&
        (!x.has('online') || e.venueType === 'LINK') &&
        (!x.has('onground') || e.venueType !== 'LINK') &&
        (!x.has('solo') || e.registrationType !== 'TEAM') &&
        (!x.has('team') || e.registrationType === 'TEAM') &&
        (!x.has('notJoined') || !registered.has(e.id))
    );
    const counts = { All: base.length } as Record<Category | 'All', number>;
    CATEGORIES.forEach((c) => (counts[c] = base.filter((e) => categoriesOf(e).includes(c)).length));
    const shown = filters.category === 'All' ? base : base.filter((e) => categoriesOf(e).includes(filters.category as Category));
    const open = shown.filter((e) => phase(e) === 'open');
    const upcoming = shown.filter((e) => phase(e) === 'upcoming').sort((a, b) => time(a.startDateTime) - time(b.startDateTime));
    const past = shown.filter((e) => phase(e) === 'past').sort((a, b) => (ends(b) || 0) - (ends(a) || 0));
    // Events in the categories this member joins most still come first, quietly.
    return { groups: { open: rankForYou(open, favourites), upcoming, past }, categoryCounts: counts };
  }, [events, filters, favourites, registered]);

  const card = (e: EventItem) => (
    <li key={e.id} className="relative min-w-0">
      <EventCard event={e} isRegistered={registered.has(e.id)} onRegisterClick={setToRegister} className="h-full" />
    </li>
  );

  const grid = 'grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3';
  const nothing = !loading && !groups.open.length && !groups.upcoming.length && !groups.past.length;

  return (
    <div className="space-y-8 pb-12">
      <header>
        <h1 className="font-display text-title-lg font-extrabold text-ink">Events</h1>
      </header>

      <EventFilters
        value={filters}
        onChange={setFilters}
        categoryCounts={categoryCounts}
        total={groups.open.length + groups.upcoming.length + groups.past.length}
      />

      {loading ? (
        <ul className={grid}>
          {Array.from({ length: 3 }, (_, i) => (
            <li key={i}>
              <EventCardSkeleton />
            </li>
          ))}
        </ul>
      ) : nothing ? (
        <EmptyState
          title={isFiltered(filters) ? 'No events match' : 'No events yet'}
          description={isFiltered(filters) ? 'Try fewer filters, or clear them.' : 'New events appear here as soon as they are published.'}
        />
      ) : (
        <>
          {groups.open.length > 0 && (
            <section aria-labelledby="ev-open" className="space-y-4">
              <h2 id="ev-open" className="font-display text-title font-bold text-ink">
                Open for sign-ups <span className="text-ink-faint">· {groups.open.length}</span>
              </h2>
              <ul className={grid}>{groups.open.map(card)}</ul>
            </section>
          )}

          {groups.upcoming.length > 0 && (
            <section aria-labelledby="ev-soon" className="space-y-4">
              <h2 id="ev-soon" className="font-display text-title font-bold text-ink">
                Coming up <span className="text-ink-faint">· {groups.upcoming.length}</span>
              </h2>
              <ul className={grid}>{groups.upcoming.map(card)}</ul>
            </section>
          )}

          {groups.past.length > 0 && (
            <section aria-labelledby="ev-past" className="space-y-4">
              <h2 id="ev-past" className="font-display text-title font-bold text-ink">
                Past events <span className="text-ink-faint">· {groups.past.length}</span>
              </h2>
              <ul className={grid}>{groups.past.slice(0, pastShown).map(card)}</ul>
              {groups.past.length > pastShown && (
                <button
                  type="button"
                  onClick={() => setPastShown((n) => n + 9)}
                  className="h-11 rounded-[8px] border border-hairline px-4 text-[0.875rem] font-semibold text-ink-muted hover:text-ink"
                >
                  Show more past events
                </button>
              )}
            </section>
          )}
        </>
      )}

      <RegistrationModal event={toRegister} isOpen={!!toRegister} onClose={() => setToRegister(null)} onSuccess={load} />
    </div>
  );
}

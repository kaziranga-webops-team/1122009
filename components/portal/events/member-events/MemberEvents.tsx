'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { X } from 'lucide-react';
import { readPageCache, writePageCache } from '@/lib/portal/pageCache';
import { getListableEvents } from '@/lib/portal/listableEvents';
import { listRegistrations } from '@/lib/portal/db/registrations';
import { listMainEvents } from '@/lib/portal/db/events';
import { useAuth } from '@/context/AuthContext';
import type { EventItem, Registration } from '@/types/portal';
import { isMockMode } from '@/lib/core/mode';
import { mockStore } from '@/lib/portal/firebase/mockStore';
import { canOrganiseEvents, canUsePortalAdmin } from '@/lib/portal/permissions';
import { categoriesOf, favouriteCategories, rankForYou, type Category } from '@/lib/portal/forYou';
import { EVENTS_LIST_KEY, festivalSpan, isFestival } from '@/lib/portal/festivals';
import { EMPTY_FILTERS, EventFilters, isFiltered, type EventFilterState } from '@/components/portal/events/EventFilters';
import { EmptyState } from '@/components/portal/ui/EmptyState';
import { usePageSearch } from '@/lib/portal/pageSearch';
import { CategorySwitch } from './CategorySwitch';
import { PosterSkeleton, PosterTile } from './PosterTile';
import { PosterRail } from './PosterRail';
import { FestivalRow, type FestivalSummary } from './FestivalBanner';

/** A festival as this page needs it: its id, name and cover. */
interface Festival {
  id: string;
  name: string;
  coverImageUrl: string | null;
}

const toFestivals = (rows: { id: string; name: string; coverImageUrl?: string | null }[]): Festival[] =>
  rows.filter((r) => isFestival(r.id)).map((r) => ({ id: r.id, name: r.name, coverImageUrl: r.coverImageUrl ?? null }));

const time = (iso?: string | null) => (iso ? new Date(iso).getTime() : NaN);

/** Results are out once a winner is named or the event is marked completed. */
const resultsOut = (e: EventItem) => Boolean(e.winner || e.resultsPublishedAt) || e.status === 'COMPLETED';

/** A section's heading, in the house's display face, with how many it holds. */
function SectionTitle({ id, children, count }: { id: string; children: React.ReactNode; count?: number }) {
  return (
    <h2 id={id} className="flex items-baseline gap-2.5 kz-serif text-[1.45rem] text-ink sm:text-[1.6rem]">
      {children}
      {count !== undefined && (
        <span className="kz-sign rounded-[6px] bg-event-accent/10 px-1.5 py-0.5 text-[0.8rem] leading-none text-event-accent nums">{count}</span>
      )}
    </h2>
  );
}

/**
 * The Events page, laid out in the order a member decides in:
 *   1. the title and the category switch, then a short filter row;
 *   2. Open for registration: what they can act on now (the main job);
 *   3. Festivals on now: a shortcut to one festival's events (only on the
 *      unfiltered page, so it never competes with a filter they chose);
 *   4. Coming up;
 *   5. for members, Waiting for results (ended, results not out yet); for
 *      organisers, Past events. Once results are out an event leaves the
 *      members' list; organisers always see everything.
 * Each event is a card: its poster, then a box with its name and date. On a
 * phone each section is a carousel (PosterRail), so nobody scrolls far. Festivals are a label,
 * not a page: `?festival=<id>` narrows this same page (lib/portal/festivals.ts).
 */
export function MemberEvents() {
  const { user } = useAuth();
  const organiser = canOrganiseEvents(user?.role);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [regs, setRegs] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<EventFilterState>(EMPTY_FILTERS);
  const search = usePageSearch('Search events');
  const [pastShown, setPastShown] = useState(10);
  const [festivals, setFestivals] = useState<Festival[]>([]);
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const festivalId = params.get('festival') || '';

  // Remember where this list was left, so an event's "All events" comes back here.
  useEffect(() => {
    sessionStorage.setItem(EVENTS_LIST_KEY, festivalId ? `${pathname}?festival=${encodeURIComponent(festivalId)}` : pathname);
  }, [pathname, festivalId]);

  const pickFestival = (id: string) => {
    router.replace(id ? `${pathname}?festival=${encodeURIComponent(id)}` : pathname, { scroll: false });
    if (id) window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const load = useCallback(async () => {
    if (!user) return;
    // Back on this page: show the last copy at once, then refresh it quietly.
    const key = `events:${user.uid}`;
    const cached = readPageCache<{ events: EventItem[]; regs: Registration[]; festivals?: Festival[] }>(key);
    if (cached) {
      setEvents(cached.events);
      setRegs(cached.regs);
      setFestivals(cached.festivals ?? []);
      setLoading(false);
    } else setLoading(true);
    try {
      if (isMockMode) {
        setEvents(mockStore.getEvents());
        setRegs(mockStore.getRegistrationsForUser(user.uid));
        setFestivals(toFestivals(mockStore.getMainEvents()));
        return;
      }
      const [allEvents, nextRegs, groups] = await Promise.all([
        getListableEvents(user.role),
        listRegistrations({ userId: user.uid }),
        // Festival names only label cards; the page still works without them.
        listMainEvents().catch(() => []),
      ]);
      const seesDrafts = canUsePortalAdmin(user.role);
      const nextEvents = allEvents.filter((e) => seesDrafts || ['PUBLISHED', 'CLOSED', 'COMPLETED'].includes(e.status));
      const nextFestivals = toFestivals(groups as Festival[]);
      setEvents(nextEvents);
      setRegs(nextRegs);
      setFestivals(nextFestivals);
      writePageCache(key, { events: nextEvents, regs: nextRegs, festivals: nextFestivals });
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

  const festivalName = useMemo(() => new Map(festivals.map((f) => [f.id, f.name])), [festivals]);
  const activeFestival = festivalId ? festivals.find((f) => f.id === festivalId) : undefined;

  const { groups, onNow } = useMemo(() => {
    const now = Date.now();
    const q = search.trim().toLowerCase();
    const ends = (e: EventItem) => time(e.endDateTime) || time(e.startDateTime);
    const isOpen = (e: EventItem) => e.status === 'PUBLISHED' && !(time(e.registrationDeadline) <= now);
    // Completed events count as past even when they carry no dates.
    const isPast = (e: EventItem) => e.status === 'COMPLETED' || ends(e) < now;
    const phase = (e: EventItem) => (isOpen(e) ? 'open' : isPast(e) ? 'past' : 'upcoming');

    // Members stop seeing an event once it is over and its results are out.
    const visible = organiser ? events : events.filter((e) => !(phase(e) === 'past' && resultsOut(e)));

    // Festivals that are on: at least one of their events is open or coming up.
    const byFestival = new Map<string, EventItem[]>();
    for (const e of visible) {
      if (!isFestival(e.mainEventId) || !festivalName.has(e.mainEventId)) continue;
      byFestival.set(e.mainEventId, [...(byFestival.get(e.mainEventId) ?? []), e]);
    }
    const onNow: FestivalSummary[] = festivals
      .filter((f) => (byFestival.get(f.id) ?? []).some((e) => phase(e) !== 'past'))
      .map((f) => ({ ...f, count: byFestival.get(f.id)!.length, span: festivalSpan(byFestival.get(f.id)!) }));

    const base = visible.filter(
      (e) =>
        (!festivalId || e.mainEventId === festivalId) &&
        (!q || e.name.toLowerCase().includes(q) || (e.venue || '').toLowerCase().includes(q)) &&
        (filters.when === 'all' || phase(e) === filters.when) &&
        (!filters.notJoined || !registered.has(e.id))
    );
    const shown = filters.category === 'All' ? base : base.filter((e) => categoriesOf(e).includes(filters.category as Category));
    const open = shown.filter((e) => phase(e) === 'open');
    const upcoming = shown.filter((e) => phase(e) === 'upcoming').sort((a, b) => time(a.startDateTime) - time(b.startDateTime));
    const past = shown.filter((e) => phase(e) === 'past').sort((a, b) => (ends(b) || 0) - (ends(a) || 0));
    // Events in the categories this member joins most still come first, quietly.
    return { groups: { open: rankForYou(open, favourites), upcoming, past }, onNow };
  }, [events, filters, search, favourites, registered, festivals, festivalName, festivalId, organiser]);

  const card = (e: EventItem, phoneOnly = false) => (
    <PosterTile
      key={e.id}
      event={e}
      phoneOnly={phoneOnly}
      isRegistered={registered.has(e.id)}
      festival={!festivalId && isFestival(e.mainEventId) ? festivalName.get(e.mainEventId) : undefined}
    />
  );

  // A new filter starts each carousel from its first card again.
  const railKey = `${filters.category}-${filters.when}-${festivalId}`;
  const onlyCategory = filters.category !== 'All' && !search.trim() && filters.when === 'all' && !filters.notJoined && !festivalId;
  const nothing = !loading && !groups.open.length && !groups.upcoming.length && !groups.past.length;
  // The festival shortcut only on the plain page: never beside a filter the member chose.
  const showFestivals =
    !festivalId && !loading && onNow.length > 0 && filters.category === 'All' && filters.when === 'all' && !filters.notJoined && !search.trim();

  return (
    <div className="space-y-10 pb-12">
      <div className="space-y-4">
        <header className="flex items-center justify-between gap-3">
          <h1 className="shrink-0 kz-serif text-[1.7rem] leading-none text-ink sm:text-[2.6rem]">Events</h1>
          <CategorySwitch value={filters.category} onChange={(category) => setFilters((f) => ({ ...f, category }))} />
        </header>

        <EventFilters
          value={filters}
          onChange={setFilters}
          organiser={organiser}
          total={groups.open.length + groups.upcoming.length + groups.past.length}
          searching={Boolean(search.trim())}
          lead={
            festivalId ? (
              <button
                type="button"
                onClick={() => pickFestival('')}
                aria-label={`Showing ${activeFestival?.name ?? 'one festival'} only. Show every event`}
                className="kz-focus inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-ink pl-4 pr-3 text-[0.875rem] font-semibold text-ink-invert hover:bg-ink/85"
              >
                {activeFestival?.name ?? 'Festival'}
                <X className="h-4 w-4" aria-hidden />
              </button>
            ) : null
          }
        />
      </div>

      {loading ? (
        <PosterRail label="Loading events">
          {Array.from({ length: 4 }, (_, i) => (
            <PosterSkeleton key={i} />
          ))}
        </PosterRail>
      ) : nothing ? (
        <>
          <EmptyState
            title={
              festivalId && !isFiltered(filters) && !search.trim()
                ? `No events in ${activeFestival?.name ?? 'this festival'} yet`
                : onlyCategory
                  ? `No ${filters.category.toLowerCase()} events yet`
                  : isFiltered(filters) || search.trim()
                    ? 'No events match'
                    : 'No events yet'
            }
            description={
              search.trim()
                ? `Nothing matches “${search.trim()}”. Try another word, or clear the search at the top.`
                : onlyCategory
                  ? 'Pick another category, or check back soon.'
                  : isFiltered(filters)
                    ? 'Try fewer filters, or clear them.'
                    : 'New events appear here as soon as they are published.'
            }
          />
          {showFestivals && (
            <section aria-labelledby="ev-fests" className="space-y-4">
              <SectionTitle id="ev-fests">Festivals on now</SectionTitle>
              <FestivalRow festivals={onNow} onOpen={pickFestival} />
            </section>
          )}
        </>
      ) : (
        <>
          {groups.open.length > 0 && (
            <section aria-labelledby="ev-open" className="space-y-4">
              <SectionTitle id="ev-open" count={groups.open.length}>
                Open for registration
              </SectionTitle>
              <PosterRail key={railKey} label="Open for registration">{groups.open.map((e) => card(e))}</PosterRail>
            </section>
          )}

          {showFestivals && (
            <section aria-labelledby="ev-fests" className="space-y-4">
              <SectionTitle id="ev-fests">Festivals on now</SectionTitle>
              <FestivalRow festivals={onNow} onOpen={pickFestival} />
            </section>
          )}

          {groups.upcoming.length > 0 && (
            <section aria-labelledby="ev-soon" className="space-y-4">
              <SectionTitle id="ev-soon" count={groups.upcoming.length}>
                Coming up
              </SectionTitle>
              <PosterRail key={railKey} label="Coming up">{groups.upcoming.map((e) => card(e))}</PosterRail>
            </section>
          )}

          {groups.past.length > 0 && (
            <section aria-labelledby="ev-past" className="space-y-4">
              <SectionTitle id="ev-past" count={groups.past.length}>
                {organiser ? 'Past events' : 'Waiting for results'}
              </SectionTitle>
              <PosterRail key={railKey} label={organiser ? 'Past events' : 'Waiting for results'}>
                {groups.past.map((e, i) => card(e, i >= pastShown))}
              </PosterRail>
              {groups.past.length > pastShown && (
                <button type="button" onClick={() => setPastShown((n) => n + 10)} className="kz-btn kz-btn--sm kz-btn--outline kz-focus text-ink max-sm:hidden">
                  Show more past events
                </button>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}

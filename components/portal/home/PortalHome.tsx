'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { readPageCache, writePageCache } from '@/lib/portal/pageCache';
import { CalendarX2 } from 'lucide-react';

import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/core/utils';
import { EventCard } from '@/components/portal/events/EventCard';
import { ResultCard } from '@/components/portal/events/ResultCard';
import { RegistrationModal } from '@/components/portal/events/registration-modal/RegistrationModal';
import { EventCardSkeleton } from '@/components/portal/ui/Skeleton';
import { MemberCard } from '@/components/portal/home/MemberCard';
import { YourRC } from '@/components/portal/home/YourRC';
import { useTermStats } from '@/components/portal/home/useTermStats';
import { favouriteCategories, rankForYou } from '@/lib/portal/forYou';
import { useAnnouncements } from '@/components/portal/home/useAnnouncements';
import { canAnnounce, isForMember } from '@/lib/portal/announcements';
import { Announcements } from '@/components/portal/home/blocks/Announcements';
import { BlockHeader } from '@/components/portal/home/blocks/BlockHeader';
import { Meetups, parseSheetDate, type MeetupCardData } from '@/components/portal/home/blocks/Meetups';
import { NextUp } from '@/components/portal/home/blocks/NextUp';
import { ClosingSoon, closingSoon } from '@/components/portal/home/blocks/ClosingSoon';
import { EventItem, Registration, MainEvent } from '@/types/portal';
import { isMockMode, db } from '@/lib/core/firebase';
import { mockStore } from '@/lib/portal/firebase/mockStore';
import {
  getAllRegistrationsGroupRef,
  getMainEventsCollectionRef,
  DEFAULT_TENURE_ID,
} from '@/lib/portal/firebase/paths';
import { organiserCommunities, organiserEventsQuery } from '@/lib/portal/organiser';
import { OrganiserDesk } from '@/components/portal/home/OrganiserDesk';
import { canOrganiseEvents, canUsePortalAdmin } from '@/lib/portal/permissions';
import { toRegion } from '@/lib/portal/regions';
import { communityBySlug } from '@/lib/communities/communities';
import { toEvents, hasResults } from '@/lib/events/events';
import { fetchEvents, fetchMeetups, toDirectImageUrl, type EventRow, type MeetupRow } from '@/lib/content/api';

/** Public results from the house sheet, shaped like portal events. */
function sheetResultsToEvents(rows: EventRow[]): EventItem[] {
  return toEvents(rows)
    .filter(hasResults)
    .map(
      (p): EventItem => ({
        id: p.id,
        name: p.title,
        description: p.description || '',
        category: p.category,
        startDateTime: p.date,
        endDateTime: p.date,
        registrationDeadline: p.date,
        venue: p.meetLink ? 'Online' : 'IIT Madras & Online',
        registrationType: 'INDIVIDUAL',
        maximumParticipants: null,
        maximumTeamSize: null,
        rulebookUrl: null,
        coverImageUrl: p.imageUrl || null,
        status: 'COMPLETED',
        createdBy: 'house_sheets',
        createdAt: p.date,
        updatedAt: p.date,
        winner: p.winner,
        runnerUp1: p.runnerUp1,
        runnerUp2: p.runnerUp2,
        honourableMentions: p.honourableMentions,
      })
    );
}

export function PortalHome() {
  const { user } = useAuth();
  const { items: allAnnouncements } = useAnnouncements(20);

  const [events, setEvents] = useState<EventItem[]>([]);
  const [managed, setManaged] = useState<EventItem[]>([]);
  const [sheetResults, setSheetResults] = useState<EventItem[]>([]);
  const [meetupRows, setMeetupRows] = useState<MeetupRow[]>([]);
  const [myRegistrations, setMyRegistrations] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);
  const [eventToRegister, setEventToRegister] = useState<EventItem | null>(null);

  const role = user?.role;
  const organiser = canOrganiseEvents(role);

  // Public data: results from the house sheet and the meetup list. Neither
  // blocks the page; each section simply stays hidden until it has rows.
  useEffect(() => {
    let live = true;
    // Shared with the public site's own copies, so each is fetched once per visit.
    fetchEvents()
      .then((rows: EventRow[]) => live && setSheetResults(sheetResultsToEvents(rows)))
      .catch(() => {});
    fetchMeetups()
      .then((rows: MeetupRow[]) => live && setMeetupRows(Array.isArray(rows) ? rows : []))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  const fetchPortalData = useCallback(async () => {
    if (!user) return;
    // Back on Home: the last copy at once, then a fresh one quietly.
    const key = `home:${user.uid}`;
    const cached = readPageCache<{ events: EventItem[]; managed: EventItem[]; regs: Registration[] }>(key);
    if (cached) {
      setEvents(cached.events);
      setManaged(cached.managed);
      setMyRegistrations(cached.regs);
      setLoading(false);
    } else setLoading(true);
    try {
      if (isMockMode) {
        const all = mockStore.getEvents();
        setEvents(all);
        // A community head's desk shows only their communities' events, as live.
        const scope = organiserCommunities(user);
        setManaged(!organiser ? [] : scope === null ? all : all.filter((e) => e.communitySlug && scope.includes(e.communitySlug)));
        setMyRegistrations(mockStore.getRegistrationsForUser(user.uid));
        return;
      }

      // Your registrations are asked for alongside the events, not after them.
      const regsPromise = getDocs(query(getAllRegistrationsGroupRef(), where('userId', '==', user.uid)));
      const mainSnap = await getDocs(getMainEventsCollectionRef(DEFAULT_TENURE_ID));
      const mainList: MainEvent[] = [];
      mainSnap.forEach((d) => mainList.push({ id: d.id, ...d.data() } as MainEvent));

      // Members see what is published; the house's event managers see drafts too.
      const seesDrafts = canUsePortalAdmin(user.role);
      const evList: EventItem[] = [];
      await Promise.all(
        mainList.map(async (m) => {
          const ref = collection(db, `tenures/${DEFAULT_TENURE_ID}/mainEvents/${m.id}/events`);
          const q = seesDrafts ? query(ref) : query(ref, where('status', 'in', ['PUBLISHED', 'CLOSED', 'COMPLETED']));
          const snap = await getDocs(q);
          snap.forEach((d) => evList.push({ id: d.id, ...d.data() } as EventItem));
        })
      );
      evList.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setEvents(evList);

      // A community head's own events, drafts included, for their summary.
      let nextManaged: EventItem[] = organiser ? evList : [];
      if (organiser && !seesDrafts) {
        const q = organiserEventsQuery(user);
        const snap = q ? await getDocs(q) : null;
        const mine: EventItem[] = [];
        snap?.forEach((d) => mine.push({ id: d.id, ...d.data() } as EventItem));
        nextManaged = mine;
      }
      setManaged(nextManaged);

      const regsSnap = await regsPromise;
      const regs: Registration[] = [];
      regsSnap.forEach((d) => {
        if (d.ref.path.includes('tenures/')) regs.push({ id: d.id, ...d.data() } as Registration);
      });
      setMyRegistrations(regs);
      writePageCache(key, { events: evList, managed: nextManaged, regs });
    } catch (err) {
      console.error('Home: could not load events', err);
    } finally {
      setLoading(false);
    }
  }, [user, organiser]);

  useEffect(() => {
    fetchPortalData();
  }, [fetchPortalData]);

  const now = Date.now();

  const openEvents = useMemo(
    () =>
      events.filter(
        (e) => e.status === 'PUBLISHED' && (!e.registrationDeadline || new Date(e.registrationDeadline).getTime() > now)
      ),
    // `now` moves every render; the list only needs to follow the events.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [events]
  );

  // What this member has signed up for before decides what comes first.
  const favourites = useMemo(() => favouriteCategories(myRegistrations, events), [myRegistrations, events]);
  // This term in numbers, printed along the bottom of the member card.
  const termStats = useTermStats(user?.region, myRegistrations, events, loading);
  const forYou = useMemo(() => rankForYou(openEvents, favourites), [openEvents, favourites]);

  const registeredIds = useMemo(
    () => new Set(myRegistrations.filter((r) => r.status === 'CONFIRMED' || r.status === 'WAITLISTED').map((r) => r.eventId)),
    [myRegistrations]
  );

  // Members see what closes soon beside Next up; organisers see Needs you.
  const closing = useMemo(() => (organiser ? [] : closingSoon(openEvents, registeredIds)), [organiser, openEvents, registeredIds]);
  const closingIds = useMemo(() => new Set(closing.map((e) => e.id)), [closing]);

  const nextUp = useMemo(() => {
    const upcoming = events
      .filter((e) => registeredIds.has(e.id) && new Date(e.endDateTime || e.startDateTime).getTime() > Date.now())
      .sort((a, b) => new Date(a.startDateTime).getTime() - new Date(b.startDateTime).getTime());
    return upcoming[0] ?? null;
  }, [events, registeredIds]);

  const results = useMemo(() => {
    const done = events.filter((e) => e.status === 'COMPLETED' || Boolean(e.winner || e.runnerUp1));
    const seen = new Set(done.map((e) => e.name.toLowerCase().trim()));
    return [...done, ...sheetResults.filter((s) => !seen.has(s.name.toLowerCase().trim()))].slice(0, 3);
  }, [events, sheetResults]);

  // Pinned first (the hook sorts them), then the newest; region posts only
  // for members of that region.
  const announcements = useMemo(
    () => allAnnouncements.filter((a) => isForMember(a, user?.region)).slice(0, 3),
    [allAnnouncements, user?.region]
  );

  const region = toRegion(user?.region);

  const meetups = useMemo(() => {
    const cards: (MeetupCardData & { region: string })[] = [];
    meetupRows.forEach((r, i) => {
      const time = parseSheetDate(r.Date);
      if (time === null || !r.Venue?.trim()) return;
      cards.push({
        key: `${r.Date}-${r.Venue}-${i}`,
        venue: r.Venue.trim(),
        date: r.Date,
        time,
        region: toRegion(r.Region),
        poster: r.Poster ? toDirectImageUrl(r.Poster) : undefined,
        instagram: r['Instagram Post']?.trim() || undefined,
      });
    });
    cards.sort((a, b) => b.time - a.time);
    const local = region && region !== 'Other' ? cards.filter((c) => c.region === region) : [];
    return local.length
      ? { title: `Meetups in ${region}`, items: local.slice(0, 3) }
      : { title: 'Recent meetups', items: cards.slice(0, 3) };
  }, [meetupRows, region]);

  if (!user) return null;

  const firstName = user.name?.trim().split(/\s+/)[0] || 'there';
  // Said like a person would; what needs you is right below, so the greeting stays one line.
  const hour = new Date().getHours();
  const greeting = hour < 5 ? 'Hello' : hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  // The desk's title says whose events these are.
  const communityNames = (user.communitySlugs ?? []).map((s) => communityBySlug(s)?.name).filter(Boolean);
  const scopeLabel =
    user.role === 'COMMUNITY_HEAD'
      ? communityNames.length
        ? `${communityNames.join(' and ')} events`
        : 'Your community events'
      : 'House events';

  return (
    // Most important first, one thing at a time: what needs you (organisers),
    // your next event, what is open, the house's news; who you are, your RC,
    // meetups and results come after, for when you have a moment.
    <div className="space-y-10 pb-12">
      <h1 className="font-display font-extrabold text-title-lg text-ink">
        {greeting}, {firstName}
      </h1>

      {/* The top row, two cards side by side on a laptop (phones stack them):
          organisers get Needs you and Next up; members get Next up and what
          closes soon, so the row is never one card with empty space beside
          it. Alone, a card keeps a readable width. */}
      {organiser
        ? (
          <div className={cn('grid gap-5', nextUp ? 'lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]' : 'max-w-3xl')}>
            <OrganiserDesk events={managed} title={scopeLabel} loading={loading} />
            {nextUp && <NextUp next={nextUp} openCount={openEvents.length} loading={false} />}
          </div>
        )
        : (nextUp || closing.length > 0) && (
          <div className={cn('grid gap-5', nextUp && closing.length ? 'lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]' : 'max-w-3xl')}>
            {nextUp && <NextUp next={nextUp} openCount={openEvents.length} loading={false} />}
            {closing.length > 0 && <ClosingSoon events={closing} onRegister={setEventToRegister} />}
          </div>
        )}

      {/* ─── Open for registration ─── */}
      <section aria-label="Events open now">
        <BlockHeader
          title={favourites.length ? 'Events picked for you' : 'Events open now'}
          href="/dashboard/events"
          linkLabel={openEvents.length > 3 ? `All ${openEvents.length}` : 'All events'}
        />
        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <EventCardSkeleton key={i} />
            ))}
          </div>
        ) : openEvents.length === 0 ? (
          <div className="flex items-center gap-3 rounded-[16px] border border-dashed border-hairline-strong p-5 text-[0.875rem] text-ink-muted">
            <CalendarX2 className="w-5 h-5 shrink-0" aria-hidden />
            No events are open for registration right now.
          </div>
        ) : (
          <ul className="flex lg:grid lg:grid-cols-3 gap-5 overflow-x-auto no-scrollbar snap-x snap-mandatory -mx-1 px-1 pb-1">
            {forYou.filter((evt) => !closingIds.has(evt.id)).slice(0, 6).map((evt) => (
              <li key={evt.id} className="snap-start shrink-0 w-[85%] sm:w-[48%] lg:w-auto">
                <EventCard event={evt} isRegistered={registeredIds.has(evt.id)} onRegisterClick={setEventToRegister} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {announcements.length > 0 && (
        <Announcements items={announcements} manageHref={canAnnounce(user) ? '/admin/announcements' : undefined} />
      )}

      {/* ─── Your house: who you are and who to ask ─── */}
      <section aria-labelledby="your-house" className="space-y-3">
        <h2 id="your-house" className="font-display font-bold text-[1.0625rem] text-ink">
          Your house
        </h2>
        {/* Laptops: the member card (with this term's numbers on it) and your
            RC as an upright card beside it, both the same height. Phones
            stack them, the RC as a row. */}
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_12.5rem]">
          <MemberCard user={user} role={user.role} stats={termStats} />
          <YourRC region={user.region} upright className="hidden lg:flex" />
          <div className="lg:hidden">
            <YourRC region={user.region} />
          </div>
        </div>
      </section>

      {meetups.items.length > 0 && <Meetups title={meetups.title} items={meetups.items} />}

      {results.length > 0 && (
        <section aria-label="Latest results">
          <BlockHeader title="Latest results" href="/events" />
          <ul className="flex lg:grid lg:grid-cols-3 gap-5 overflow-x-auto no-scrollbar snap-x snap-mandatory -mx-1 px-1 pb-1">
            {results.map((evt) => (
              <li key={evt.id} className="snap-start shrink-0 w-[85%] sm:w-[48%] lg:w-auto">
                <ResultCard event={evt} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <RegistrationModal
        event={eventToRegister}
        isOpen={!!eventToRegister}
        onClose={() => setEventToRegister(null)}
        onSuccess={fetchPortalData}
      />
    </div>
  );
}

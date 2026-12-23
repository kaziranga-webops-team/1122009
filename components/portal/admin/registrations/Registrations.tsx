'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { EventItem, Registration, MainEvent } from '@/types/portal';
import { isMockMode } from '@/lib/core/mode';
import { organiserCommunities, organiserEvents, organiserRegistrations } from '@/lib/portal/organiser';
import { listRegistrations } from '@/lib/portal/db/registrations';
import { listMainEvents } from '@/lib/portal/db/events';
import { DEFAULT_TENURE_ID } from '@/lib/portal/tenure';
import { canOrganiseEvents } from '@/lib/portal/permissions';
import { mockStore } from '@/lib/portal/firebase/mockStore';
import { RegistrationTable } from '@/components/portal/admin/registration-table/RegistrationTable';
import { RowSkeleton } from '@/components/portal/ui/Skeleton';
import { AdminNavTabs } from '@/components/portal/admin/AdminNavTabs';

export function Registrations() {
  const { user } = useAuth();
  const router = useRouter();
  const eventParam = useSearchParams().get('event');

  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [mainEvents, setMainEvents] = useState<MainEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user && !canOrganiseEvents(user.role)) {
      router.replace('/dashboard');
      return;
    }

    const fetchData = async () => {
      setLoading(true);
      if (isMockMode) {
        // Same limits as the live queries: a community head sees only the
        // events (and sign-ups) of the communities they lead.
        const scope = organiserCommunities(user);
        const mockEvents = mockStore
          .getEvents()
          .filter((e) => scope === null || (e.communitySlug && scope.includes(e.communitySlug)));
        const ids = new Set(mockEvents.map((e) => e.id));
        const sortedMockRegs = mockStore
          .getRegistrations()
          .filter((r) => ids.has(r.eventId))
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setRegistrations(sortedMockRegs);
        setEvents(mockEvents);
        setMainEvents([
          {
            id: 'communityDayAug26',
            name: 'Community Day',
            tenureId: '2026-2027',
            description: '',
            status: 'PUBLISHED',
            createdAt: '',
            updatedAt: '',
          },
        ]);
        setLoading(false);
      } else {
        try {
          const [latest, one, evs, mainEvList] = await Promise.all([
            organiserRegistrations(user),
            // The latest across events, plus the whole register of the one asked for.
            eventParam ? listRegistrations({ eventId: eventParam, communitySlugs: organiserCommunities(user) }) : [],
            organiserEvents(user),
            listMainEvents(DEFAULT_TENURE_ID),
          ]);
          const regList: Registration[] = Array.from(new Map([...(latest ?? []), ...one].map((r) => [r.id, r])).values());
          const evList: EventItem[] = evs ?? [];

          regList.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
          setRegistrations(regList);
          setEvents(evList);
          setMainEvents(mainEvList);
        } catch (err) {
          console.error('Error fetching registrations:', err);
        } finally {
          setLoading(false);
        }
      }
    };

    fetchData();
  }, [user, router, eventParam]);

  if (!user || !canOrganiseEvents(user.role)) return null;

  return (
    <div>
      <AdminNavTabs />

      <div className="space-y-4">
        {loading ? (
          <div className="space-y-3">
            <RowSkeleton />
            <RowSkeleton />
            <RowSkeleton />
            <RowSkeleton />
          </div>
        ) : (
          <RegistrationTable
            registrations={registrations}
            events={events}
            mainEvents={mainEvents}
            initialEventId={eventParam}
            fill
            title="Registrations"
          />
        )}
      </div>
    </div>
  );
}

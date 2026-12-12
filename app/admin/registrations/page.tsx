'use client';
export const dynamic = 'force-dynamic';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { EventItem, Registration, MainEvent } from '@/types/portal';
import { isMockMode } from '@/lib/core/firebase';
import { organiserEventsQuery, organiserRegistrationsQuery } from '@/lib/portal/organiser';
import { canOrganiseEvents } from '@/lib/portal/permissions';
import { mockStore } from '@/lib/portal/firebase/mockStore';
import { getDocs } from 'firebase/firestore';
import {
  getMainEventsCollectionRef,
  DEFAULT_TENURE_ID,
} from '@/lib/portal/firebase/paths';
import { RegistrationTable } from '@/components/portal/admin/registration-table/RegistrationTable';
import { SectionHeading } from '@/components/portal/ui/Section';
import { RowSkeleton } from '@/components/portal/ui/Skeleton';
import { AdminNavTabs } from '@/components/portal/admin/AdminNavTabs';

export default function ClassicAdminRegistrationsPage() {
  const { user } = useAuth();
  const router = useRouter();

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
        const sortedMockRegs = [...mockStore.getRegistrations()].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        );
        setRegistrations(sortedMockRegs);
        setEvents(mockStore.getEvents());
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
          const regQuery = organiserRegistrationsQuery(user);
          const regSnap = regQuery ? await getDocs(regQuery) : null;
          const regList: Registration[] = [];
          regSnap?.forEach((d) => {
            if (d.ref.path.includes('tenures/')) {
              const data = d.data();
              regList.push({
                id: d.id,
                ...data,
                nameSnapshot: data.nameSnapshot || data.name || '',
                emailSnapshot: data.emailSnapshot || data.email || '',
                phoneSnapshot: data.phoneSnapshot || data.phone || '',
                regionSnapshot: data.regionSnapshot || data.region || '',
                levelSnapshot: data.levelSnapshot || data.level || '',
                programmeSnapshot: data.programmeSnapshot || data.programme || '',
              } as Registration);
            }
          });

          const evQuery = organiserEventsQuery(user);
          const evSnap = evQuery ? await getDocs(evQuery) : null;
          const evList: EventItem[] = [];
          evSnap?.forEach((d) => {
            if (d.ref.path.includes('tenures/')) {
              evList.push({ id: d.id, ...d.data() } as EventItem);
            }
          });

          const mainEvSnap = await getDocs(getMainEventsCollectionRef(DEFAULT_TENURE_ID));
          const mainEvList: MainEvent[] = [];
          mainEvSnap.forEach((d) => {
            mainEvList.push({ id: d.id, ...d.data() } as MainEvent);
          });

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
  }, [user, router]);

  if (!user || !canOrganiseEvents(user.role)) return null;

  return (
    <div>
      <AdminNavTabs />

      <div className="space-y-7">
        <SectionHeading
          title="Registrations"
          size="lg"
          as="h1"
        />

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
          />
        )}
      </div>
    </div>
  );
}

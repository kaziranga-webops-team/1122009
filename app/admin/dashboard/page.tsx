'use client';
export const dynamic = 'force-dynamic';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { EventItem, Registration, MainEvent } from '@/types/portal';
import { isMockMode } from '@/lib/firebase';
import { mockStore } from '@/lib/portal/firebase/mockStore';
import { getDocs } from 'firebase/firestore';
import {
  getAllEventsGroupRef,
  getAllRegistrationsGroupRef,
  getMainEventsCollectionRef,
  DEFAULT_TENURE_ID,
} from '@/lib/portal/firebase/paths';
import { Card } from '@/components/portal/ui/Card';
import { Button } from '@/components/portal/ui/Button';
import { Badge } from '@/components/portal/ui/Badge';
import { Stat } from '@/components/portal/ui/Stat';
import { SectionHeading } from '@/components/portal/ui/Section';
import { EmptyState } from '@/components/portal/ui/EmptyState';
import { RowSkeleton } from '@/components/portal/ui/Skeleton';
import { AnimatedNumber } from '@/components/portal/ui/AnimatedNumber';
import { Reveal } from '@/components/portal/ui/Motion';
import { CSVExportButton } from '@/components/portal/admin/CSVExportButton';
import { AdminNavTabs } from '@/components/portal/admin/AdminNavTabs';
import { eventStatusLabel } from '@/lib/portal/eventStatus';
import { Calendar, ClipboardCheck, PlusCircle, CalendarX2, ArrowUpRight, LayoutList } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const router = useRouter();

  const [events, setEvents] = useState<EventItem[]>([]);
  const [mainEvents, setMainEvents] = useState<MainEvent[]>([]);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user && user.role === 'USER') {
      router.replace('/dashboard');
      return;
    }

    const fetchData = async () => {
      setLoading(true);
      if (isMockMode) {
        setEvents(mockStore.getEvents());
        const sortedMockRegs = [...mockStore.getRegistrations()].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        );
        setRegistrations(sortedMockRegs);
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
          const evSnap = await getDocs(getAllEventsGroupRef());
          const evs: EventItem[] = [];
          evSnap.forEach((d) => {
            if (d.ref.path.includes('tenures/')) {
              evs.push({ id: d.id, ...d.data() } as EventItem);
            }
          });

          const regSnap = await getDocs(getAllRegistrationsGroupRef());
          const regs: Registration[] = [];
          regSnap.forEach((d) => {
            if (d.ref.path.includes('tenures/')) {
              const data = d.data();
              regs.push({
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

          const mainSnap = await getDocs(getMainEventsCollectionRef(DEFAULT_TENURE_ID));
          const mains: MainEvent[] = [];
          mainSnap.forEach((d) => mains.push({ id: d.id, ...d.data() } as MainEvent));

          evs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
          setEvents(evs);
          regs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
          setRegistrations(regs);
          mains.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
          setMainEvents(mains);
        } catch (err) {
          console.error('Admin dashboard fetch error:', err);
        } finally {
          setLoading(false);
        }
      }
    };

    fetchData();
  }, [user, router]);

  if (!user || user.role === 'USER') return null;

  const publishedEvents = events.filter((e) => e.status === 'PUBLISHED');
  const confirmedRegistrations = registrations.filter((r) => r.status === 'CONFIRMED');

  const draftEvents = events.filter((e) => e.status === 'DRAFT');

  /** Sub-events bucketed under their parent festival, empty buckets dropped. */
  const eventGroups = mainEvents
    .map((main) => ({
      id: main.id,
      name: main.name,
      items: events.filter((e) => e.mainEventId === main.id),
    }))
    .filter((g) => g.items.length > 0);

  // Sign-ups by event: the statistic organisers ask for most, ranked.
  const byEvent = events
    .map((e) => ({ e, n: confirmedRegistrations.filter((r) => r.eventId === e.id).length }))
    .filter((x) => x.n > 0 || x.e.status === 'PUBLISHED')
    .sort((a, b) => b.n - a.n)
    .slice(0, 8);
  const topCount = Math.max(1, ...byEvent.map((x) => x.n));
  const waitlisted = registrations.filter((r) => r.status === 'WAITLISTED').length;

  const tiles = [
    { label: 'Events', value: events.length, line: `${publishedEvents.length} open · ${draftEvents.length} draft` },
    { label: 'Open now', value: publishedEvents.length, line: 'Taking sign-ups' },
    { label: 'Signed up', value: confirmedRegistrations.length, line: 'Confirmed, across all events' },
    { label: 'Waitlist', value: waitlisted, line: waitlisted ? 'Waiting for a seat' : 'Nobody waiting' },
  ];

  return (
    <div>
      <AdminNavTabs />

      <div className="space-y-8">
        <SectionHeading
          title="Numbers"
          size="lg"
          as="h1"
          actions={<CSVExportButton registrations={confirmedRegistrations} filename="all_kaziranga_registrations.csv" variant="secondary" />}
        />

        {/* Four flat tiles: the count, in words anyone would use. Radii 16px. */}
        <dl className="grid grid-cols-2 overflow-hidden rounded-[16px] border border-hairline bg-surface-raised lg:grid-cols-4">
          {tiles.map((t, i) => (
            <div key={t.label} className={`p-4 sm:p-5 ${i % 2 === 1 ? 'border-l border-hairline' : ''} ${i >= 2 ? 'border-t border-hairline lg:border-t-0' : ''} ${i === 2 ? 'lg:border-l' : ''}`}>
              <dt className="text-[0.875rem] font-semibold text-ink-muted">{t.label}</dt>
              <dd className="mt-1 font-display text-[1.75rem] font-extrabold text-ink nums">{loading ? '–' : t.value}</dd>
              <dd className="text-[0.8125rem] text-ink-faint">{t.line}</dd>
            </div>
          ))}
        </dl>

        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-3 xl:gap-8">
          {/* ─── Sign-ups by event ─── */}
          <section className="min-w-0 space-y-4 xl:col-span-2" aria-labelledby="by-event">
            <div className="flex items-center justify-between gap-3">
              <h2 id="by-event" className="font-display text-[1.125rem] font-bold text-ink">Sign-ups by event</h2>
              <Link href="/admin/events" className="inline-flex h-11 items-center gap-1 text-[0.8125rem] font-semibold text-brand hover:underline underline-offset-4">
                All events <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </div>

            {loading ? (
              <div className="space-y-3">
                <RowSkeleton />
                <RowSkeleton />
              </div>
            ) : byEvent.length === 0 ? (
              <EmptyState icon={<CalendarX2 />} title="No sign-ups yet" description="Once events open, who signs up for what shows here." />
            ) : (
              <ul className="rounded-[16px] border border-hairline bg-surface-raised p-2">
                {byEvent.map(({ e, n }) => {
                  const cap = e.maximumParticipants || 0;
                  return (
                    <li key={e.id}>
                      <Link href={`/admin/events/${e.id}`} className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 rounded-[8px] px-3 py-3 transition-colors hover:bg-surface-sunken">
                        <span className="truncate text-[0.9375rem] font-semibold text-ink">{e.name}</span>
                        <span className="text-[0.8125rem] text-ink-muted nums">
                          {n}
                          {cap ? ` of ${cap}` : ''} · {eventStatusLabel(e.status)}
                        </span>
                        <span className="col-span-2 h-2 overflow-hidden rounded-full bg-surface-sunken">
                          <span className="block h-full rounded-full bg-brand transition-colors group-hover:bg-brand/80" style={{ width: `${(cap ? Math.min(1, n / cap) : n / topCount) * 100}%` }} />
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* ─── Recent sign-ups ─── */}
          <section className="space-y-4 xl:col-span-1" aria-labelledby="recent">
            <div className="flex items-center justify-between gap-3">
              <h2 id="recent" className="font-display text-[1.125rem] font-bold text-ink">Recent sign-ups</h2>
              <Link href="/admin/registrations" className="inline-flex h-11 items-center gap-1 text-[0.8125rem] font-semibold text-brand hover:underline underline-offset-4">
                All <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            </div>
            <div className="rounded-[16px] border border-hairline bg-surface-raised">
              {confirmedRegistrations.length === 0 ? (
                <p className="px-5 py-10 text-center text-[0.875rem] text-ink-muted">No sign-ups yet.</p>
              ) : (
                <ul className="divide-y divide-hairline">
                  {confirmedRegistrations.slice(0, 6).map((reg) => (
                    <li key={reg.id} className="space-y-0.5 px-4 py-3">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="truncate text-[0.875rem] font-semibold text-ink">{reg.nameSnapshot}</span>
                        <time className="shrink-0 text-[0.75rem] text-ink-faint nums">{new Date(reg.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</time>
                      </div>
                      <p className="truncate text-[0.8125rem] text-ink-muted">{reg.eventTitle}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import type { EventItem } from '@/types/portal';
import { RegistrationModal } from '@/components/portal/events/registration-modal/RegistrationModal';
import { Button } from '@/components/portal/ui/Button';
import { EmptyState } from '@/components/portal/ui/EmptyState';
import { SectionHeading } from '@/components/portal/ui/Section';
import { ArrowLeft, CalendarX2 } from 'lucide-react';
import { useFestivalDetail } from './useFestivalDetail';
import { useActivityFilters } from './useActivityFilters';
import { filterActivities } from './utils';
import { FestivalSkeleton } from './FestivalSkeleton';
import { FestivalMasthead } from './FestivalMasthead';
import { ActivityFilterToolbar } from './ActivityFilterToolbar';
import { ActivityList } from './ActivityList';

/** A festival's page: its masthead, then every activity in it, with search and filters. */
export function FestivalPage() {
  const params = useParams();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const groupId = params.id as string;

  const { group, subEvents, myRegistrations, loading, error, fetchDetail } = useFestivalDetail({
    groupId,
    user,
    authLoading,
  });
  const [selectedEventToRegister, setSelectedEventToRegister] = useState<EventItem | null>(null);
  const {
    searchQuery,
    setSearchQuery,
    activeCategory,
    setActiveCategory,
    activeTiming,
    setActiveTiming,
    categoryCounts,
    timingCounts,
  } = useActivityFilters(subEvents);

  const registeredEventIds = new Set(myRegistrations.filter((r) => r.status === 'CONFIRMED').map((r) => r.eventId));

  if (loading || authLoading) {
    return <FestivalSkeleton />;
  }

  if (!group) {
    return (
      <div className="max-w-2xl mx-auto py-10">
        <EmptyState
          icon={<CalendarX2 />}
          title="Festival not found"
          description="This collection may have been removed or renamed."
          action={
            <Button
              variant="primary"
              onClick={() => router.push('/dashboard/events')}
              leftIcon={<ArrowLeft className="w-4 h-4" />}
            >
              Back to events
            </Button>
          }
        />
      </div>
    );
  }

  const filteredEvents = filterActivities(subEvents, { searchQuery, activeCategory, activeTiming });

  const sortedEvents = [...filteredEvents].sort(
    (a, b) =>
      new Date(b.startDateTime || b.createdAt).getTime() -
      new Date(a.startDateTime || a.createdAt).getTime()
  );

  const hasFilters =
    activeCategory !== 'All' || activeTiming !== 'All' || Boolean(searchQuery.trim());

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      <button
        onClick={() => router.push('/dashboard/events')}
        className="inline-flex items-center gap-1.5 text-caption font-display font-semibold text-ink-muted hover:text-ink transition-colors"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden />
        All events
      </button>

      {/* ─── Full-bleed festival masthead ─── */}
      <FestivalMasthead group={group} activityCount={subEvents.length} />

      {/* ─── Activities ─── */}
      <section className="space-y-5">
        <SectionHeading title="Activities" size="md" />

        <ActivityFilterToolbar
          totalCount={subEvents.length}
          filteredCount={sortedEvents.length}
          hasFilters={hasFilters}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          activeCategory={activeCategory}
          setActiveCategory={setActiveCategory}
          activeTiming={activeTiming}
          setActiveTiming={setActiveTiming}
          categoryCounts={categoryCounts}
          timingCounts={timingCounts}
        />

        <ActivityList
          error={error}
          events={sortedEvents}
          hasFilters={hasFilters}
          registeredEventIds={registeredEventIds}
          onRegisterClick={setSelectedEventToRegister}
          onClearFilters={() => {
            setActiveCategory('All');
            setActiveTiming('All');
          }}
        />
      </section>

      <RegistrationModal
        event={selectedEventToRegister}
        isOpen={!!selectedEventToRegister}
        onClose={() => setSelectedEventToRegister(null)}
        onSuccess={fetchDetail}
      />
    </div>
  );
}

'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/portal/ui/Button';
import { ConfirmModal } from '@/components/portal/ui/ConfirmModal';
import { SectionHeading } from '@/components/portal/ui/Section';
import { AdminNavTabs } from '@/components/portal/admin/AdminNavTabs';
import { PlusCircle } from 'lucide-react';
import { useAdminEvents } from './useAdminEvents';
import { useEventActions } from './useEventActions';
import { filterEvents, groupEvents } from './utils';
import { EventFilters } from './EventFilters';
import { EventGroupList } from './EventGroupList';

/** Event management: every event this organiser runs, grouped by festival, with search and filters. */
export function EventsList() {
  const { user } = useAuth();

  const { events, mainEvents, loading, fetchEvents } = useAdminEvents(user);
  const [selectedMainEventId, setSelectedMainEventId] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const {
    deleteEventId,
    setDeleteEventId,
    isDeleting,
    handleStatusChange,
    handleDeleteEvent,
    executeDeleteEvent,
  } = useEventActions({ user, events, fetchEvents });

  const filteredEvents = filterEvents(events, selectedStatus, searchQuery);

  const hasActiveFilters =
    selectedMainEventId !== 'ALL' ||
    selectedStatus !== 'ALL' ||
    Boolean(searchQuery.trim());

  const resetFilters = () => {
    setSelectedMainEventId('ALL');
    setSelectedStatus('ALL');
    setSearchQuery('');
  };

  const groups = groupEvents(mainEvents, filteredEvents, selectedMainEventId);

  const totalEventCount = events.length;
  const filteredEventCount = filteredEvents.length;

  return (
    <div>
      <AdminNavTabs />

      <div className="space-y-7">
        <SectionHeading
          title="Event management"
          size="lg"
          as="h1"
          actions={
            <Link href="/admin/events/new">
              <Button variant="primary" leftIcon={<PlusCircle className="w-4 h-4" />}>
                New event
              </Button>
            </Link>
          }
        />

        <EventFilters
          totalCount={totalEventCount}
          filteredCount={filteredEventCount}
          hasActiveFilters={hasActiveFilters}
          onReset={resetFilters}
          mainEvents={mainEvents}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          selectedMainEventId={selectedMainEventId}
          setSelectedMainEventId={setSelectedMainEventId}
          selectedStatus={selectedStatus}
          setSelectedStatus={setSelectedStatus}
        />

        <EventGroupList
          loading={loading}
          groups={groups}
          noEvents={events.length === 0}
          onStatusChange={handleStatusChange}
          onDelete={user?.role === 'SUPER_ADMIN' ? handleDeleteEvent : undefined}
        />
      </div>

      <ConfirmModal
        isOpen={!!deleteEventId}
        onClose={() => setDeleteEventId(null)}
        onConfirm={executeDeleteEvent}
        title="Delete this event?"
        message="The activity and every participant registration attached to it are removed permanently. This cannot be undone."
        confirmText="Delete event"
        cancelText="Keep it"
        variant="danger"
        isLoading={isDeleting}
      />
    </div>
  );
}

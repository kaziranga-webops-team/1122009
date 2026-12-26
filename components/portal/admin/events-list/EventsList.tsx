'use client';

import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { SectionHeading } from '@/components/portal/ui/Section';
import { AdminNavTabs } from '@/components/portal/admin/AdminNavTabs';
import { useAdminEvents } from './useAdminEvents';
import { useEventActions } from './useEventActions';
import { filterEvents, groupEvents } from './utils';
import { EventFilters } from './EventFilters';
import { StatusFilter } from '@/components/portal/ui/StatusFilter';
import { EventGroupList } from './EventGroupList';
import { DeleteEventWindow } from './DeleteEventWindow';

/** Events: every event this organiser runs, grouped by festival, with search and filters. */
export function EventsList() {
  const { user } = useAuth();

  const { events, mainEvents, loading, fetchEvents } = useAdminEvents(user);
  const [selectedMainEventId, setSelectedMainEventId] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const {
    setDeleteEventId,
    isDeleting,
    handleStatusChange,
    handleDeleteEvent,
    executeDeleteEvent,
    deleting,
    executeHideEvent,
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

  const count = (status: string) => events.filter((e) => e.status === status).length;
  const totalEventCount = events.length;
  const filteredEventCount = filteredEvents.length;

  return (
    <div>
      <AdminNavTabs />

      <div className="space-y-5">
        <SectionHeading
          title="Events"
          size="lg"
          as="h1"
        />

        {!loading && events.length > 0 && (
          <StatusFilter
            label="Show events by status"
            all="ALL"
            value={selectedStatus}
            onChange={setSelectedStatus}
            items={[
              { value: 'ALL', label: 'All', count: events.length },
              { value: 'PUBLISHED', label: 'Open', count: count('PUBLISHED'), dot: 'bg-signal-live' },
              { value: 'DRAFT', label: 'Drafts', count: count('DRAFT'), dot: 'bg-ink-faint' },
              { value: 'CLOSED', label: 'Closed', count: count('CLOSED'), dot: 'bg-signal-danger' },
              { value: 'COMPLETED', label: 'Finished', count: count('COMPLETED'), dot: 'bg-signal-info' },
            ]}
          />
        )}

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

      <DeleteEventWindow
        event={deleting}
        busy={isDeleting}
        onClose={() => setDeleteEventId(null)}
        onDelete={executeDeleteEvent}
        onHide={executeHideEvent}
      />
    </div>
  );
}

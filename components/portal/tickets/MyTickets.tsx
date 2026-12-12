'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { Registration } from '@/types/portal';
import { Button } from '@/components/portal/ui/Button';
import { ConfirmModal } from '@/components/portal/ui/ConfirmModal';
import { EmptyState } from '@/components/portal/ui/EmptyState';
import { EventCardSkeleton } from '@/components/portal/ui/Skeleton';
import { RegistrationModal } from '@/components/portal/events/registration-modal/RegistrationModal';
import { SubmissionModal } from '@/components/portal/events/SubmissionModal';
import { CalendarX2, ArrowRight } from 'lucide-react';
import type { TicketStatusFilter, TicketViewMode } from './types';
import { useMyRegistrations } from './useMyRegistrations';
import { useSubmissionModal } from './useSubmissionModal';
import { useCancelRegistration } from './useCancelRegistration';
import { useFilteredTickets } from './useFilteredTickets';
import { TicketsHeader } from './TicketsHeader';
import { TicketFilterToolbar } from './TicketFilterToolbar';
import { TicketTimeline } from './TicketTimeline';
import { TicketGroups } from './TicketGroups';

/** "My tickets": the member's registrations as cards by festival or as a timeline. */
export function MyTickets() {
  const { user } = useAuth();
  const { registrations, mainEvents, eventsMap, loading, fetchMyRegs } = useMyRegistrations(user);
  const [viewMode, setViewMode] = useState<TicketViewMode>('cards');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<TicketStatusFilter>('ALL');
  const [festivalFilter, setFestivalFilter] = useState('ALL');
  /** Groups start expanded; ids land here only once explicitly collapsed. */
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());

  const { isSubmissionModalOpen, setIsSubmissionModalOpen, activeRegForSubmission, openSubmissionModal } =
    useSubmissionModal();

  const { cancelRegId, setCancelRegId, isCancelling, handleCancelRegistration, executeCancelRegistration } =
    useCancelRegistration(user, registrations, fetchMyRegs);

  // Edit Registration state
  const [activeRegForEdit, setActiveRegForEdit] = useState<Registration | null>(null);

  const toggleGroup = (groupId: string) => {
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(groupId)) {
        next.delete(groupId);
      } else {
        next.add(groupId);
      }
      return next;
    });
  };

  if (!user) return null;

  const {
    activeRegistrations,
    filteredRegistrations,
    hasActiveFilters,
    groups,
    chronologicalRegs,
    confirmedCount,
    pendingCount,
  } = useFilteredTickets({ registrations, mainEvents, eventsMap, searchQuery, statusFilter, festivalFilter });

  const resetFilters = () => {
    setFestivalFilter('ALL');
    setStatusFilter('ALL');
    setSearchQuery('');
  };

  return (
    <div className="space-y-8">
      <TicketsHeader viewMode={viewMode} setViewMode={setViewMode} />

      {/* ─── Filter Toolbar ─── */}
      {activeRegistrations.length > 0 && (
        <TicketFilterToolbar
          activeCount={activeRegistrations.length}
          filteredCount={filteredRegistrations.length}
          confirmedCount={confirmedCount}
          pendingCount={pendingCount}
          mainEvents={mainEvents}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          festivalFilter={festivalFilter}
          setFestivalFilter={setFestivalFilter}
          hasActiveFilters={hasActiveFilters}
          resetFilters={resetFilters}
        />
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          <EventCardSkeleton />
          <EventCardSkeleton />
          <EventCardSkeleton />
        </div>
      ) : groups.length === 0 ? (
        <EmptyState
          icon={<CalendarX2 />}
          title={hasActiveFilters ? 'No matching registrations' : 'No registrations yet'}
          description={
            hasActiveFilters
              ? 'Try adjusting your search query or filters to find what you need.'
              : "You haven't entered any Kaziranga House events. Browse what's open and claim your seat."
          }
          action={
            hasActiveFilters ? (
              <Button variant="secondary" size="md" onClick={resetFilters}>
                Clear filters
              </Button>
            ) : (
              <Link href="/dashboard/events">
                <Button variant="primary" size="lg" rightIcon={<ArrowRight className="w-4 h-4" />}>
                  Explore events
                </Button>
              </Link>
            )
          }
        />
      ) : viewMode === 'agenda' ? (
        <TicketTimeline
          chronologicalRegs={chronologicalRegs}
          eventsMap={eventsMap}
          openSubmissionModal={openSubmissionModal}
          handleCancelRegistration={handleCancelRegistration}
        />
      ) : (
        <TicketGroups
          groups={groups}
          collapsedGroups={collapsedGroups}
          toggleGroup={toggleGroup}
          eventsMap={eventsMap}
          onEdit={setActiveRegForEdit}
          handleCancelRegistration={handleCancelRegistration}
          openSubmissionModal={openSubmissionModal}
        />
      )}

      {isSubmissionModalOpen && activeRegForSubmission && (
        <SubmissionModal
          isOpen={isSubmissionModalOpen}
          onClose={() => setIsSubmissionModalOpen(false)}
          event={eventsMap[activeRegForSubmission.eventId]}
          registration={activeRegForSubmission}
          onSuccess={fetchMyRegs}
        />
      )}

      <ConfirmModal
        isOpen={!!cancelRegId}
        onClose={() => setCancelRegId(null)}
        onConfirm={executeCancelRegistration}
        title="Cancel this registration?"
        message="Your reserved spot is released immediately. You can register again later while open seats remain."
        confirmText="Yes, cancel it"
        cancelText="Keep my spot"
        variant="danger"
        isLoading={isCancelling}
      />

      {activeRegForEdit && eventsMap[activeRegForEdit.eventId] && (
        <RegistrationModal
          event={eventsMap[activeRegForEdit.eventId]}
          existingRegistration={activeRegForEdit}
          isOpen={!!activeRegForEdit}
          onClose={() => setActiveRegForEdit(null)}
          onSuccess={() => {
            setActiveRegForEdit(null);
            fetchMyRegs();
          }}
        />
      )}
    </div>
  );
}

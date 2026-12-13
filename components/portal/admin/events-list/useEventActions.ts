'use client';

import { eventStatusLabel } from '@/lib/portal/eventStatus';
import { useState } from 'react';
import type { EventItem, UserProfile } from '@/types/portal';
import { isMockMode } from '@/lib/core/mode';
import { mockStore } from '@/lib/portal/firebase/mockStore';
import { sendNotice } from '@/lib/portal/portalApi';
import { DEFAULT_TENURE_ID, DEFAULT_MAIN_EVENT_ID } from '@/lib/portal/tenure';
import { deleteEvent, updateEvent } from '@/lib/portal/db/events';
import { useToast } from '@/components/portal/ui/Toast';

interface UseEventActionsArgs {
  user: UserProfile | null;
  events: EventItem[];
  fetchEvents: () => Promise<void>;
}

/**
 * Changing an event's status and deleting it (after asking), telling members
 * when an event appears or disappears.
 */
export function useEventActions({ user, events, fetchEvents }: UseEventActionsArgs) {
  const toast = useToast();
  const [deleteEventId, setDeleteEventId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleStatusChange = async (eventId: string, newStatus: string) => {
    if (!user) return;

    const eventName = events.find((e) => e.id === eventId)?.name ?? 'Event';
    const pretty = eventStatusLabel(newStatus);

    if (isMockMode) {
      mockStore.updateEvent(eventId, { status: newStatus as any }, user);
      fetchEvents();
      toast.success(pretty, eventName);
      return;
    }

    try {
      const evt = events.find((e) => e.id === eventId);
      if (!evt) throw new Error('Event not found');
      const wasPublished = evt.status === 'PUBLISHED';
      const willBePublished = newStatus === 'PUBLISHED';
      const hasBeenPublished = Boolean(evt.hasBeenPublished || wasPublished || willBePublished);

      await updateEvent(eventId, { status: newStatus as EventItem['status'], hasBeenPublished });

      const path = {
        tenureId: evt.tenureId || DEFAULT_TENURE_ID,
        mainEventId: evt.mainEventId || DEFAULT_MAIN_EVENT_ID,
        eventId,
      };
      if (!wasPublished && willBePublished) {
        await sendNotice({ kind: 'EVENT_STATUS', event: path, change: evt.hasBeenPublished ? 'REPUBLISHED' : 'PUBLISHED' });
      } else if (wasPublished && !willBePublished) {
        await sendNotice({ kind: 'EVENT_STATUS', event: path, change: 'REMOVED' });
      }

      fetchEvents();
      toast.success(pretty, eventName);
    } catch (err) {
      console.error('Status update error:', err);
      toast.error('Could not update status', 'The change was not saved. Please try again.');
    }
  };

  const handleDeleteEvent = (eventId: string) => {
    setDeleteEventId(eventId);
  };

  const executeDeleteEvent = async () => {
    if (!user || !deleteEventId) return;

    setIsDeleting(true);
    const deletedName = events.find((e) => e.id === deleteEventId)?.name ?? 'Event';

    if (isMockMode) {
      mockStore.deleteEvent(deleteEventId, user);
      setIsDeleting(false);
      setDeleteEventId(null);
      fetchEvents();
      toast.success('Event deleted', `${deletedName} and its registrations were removed.`);
    } else {
      try {
        const evt = events.find((e) => e.id === deleteEventId);
        if (!evt) throw new Error('Event not found');
        await deleteEvent(deleteEventId);

        if (evt.status === 'PUBLISHED') {
          await sendNotice({ kind: 'EVENT_DELETED', name: deletedName });
        }

        setIsDeleting(false);
        setDeleteEventId(null);
        fetchEvents();
        toast.success('Event deleted', `${deletedName} was removed.`);
      } catch (err) {
        console.error('Delete event error:', err);
        setIsDeleting(false);
        setDeleteEventId(null);
        const why = err instanceof Error && err.message.includes("can't be deleted") ? err.message : 'The event was not removed. Please try again.';
        toast.error('Could not delete event', why);
      }
    }
  };

  return {
    deleteEventId,
    setDeleteEventId,
    isDeleting,
    handleStatusChange,
    handleDeleteEvent,
    executeDeleteEvent,
  };
}

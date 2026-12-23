'use client';

import { useState } from 'react';
import type { Registration, UserProfile } from '@/types/portal';
import { isMockMode } from '@/lib/core/mode';
import { sendNotice } from '@/lib/portal/portalApi';
import { mockStore } from '@/lib/portal/firebase/mockStore';
import { updateRegistration } from '@/lib/portal/db/registrations';
import { addNotification } from '@/lib/portal/db/people';
import { DEFAULT_MAIN_EVENT_ID, DEFAULT_TENURE_ID } from '@/lib/portal/tenure';
import { useToast } from '@/components/portal/ui/Toast';

/** The notices after a cancellation: if one fails, the seat is still given back. */
const quietly = (work: Promise<unknown>) => work.catch((e) => console.warn('After cancelling:', e));

/** Asks before cancelling a registration, then cancels it, says so, and tells whoever needs to know. */
export function useCancelRegistration(user: UserProfile | null, onDone: () => void) {
  const toast = useToast();
  const [asking, setAsking] = useState<Registration | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const confirm = async () => {
    const reg = asking;
    if (!user || !reg) return;
    setCancelling(true);
    try {
      if (isMockMode) mockStore.cancelRegistration(reg.id, user.uid);
      // The database frees the seat itself.
      else await updateRegistration(reg.id, { status: 'CANCELLED' });
    } catch (err) {
      console.error('Cancel registration error:', err);
      toast.error('Could not cancel', 'You still have your seat. Please try again in a moment.');
      setCancelling(false);
      return;
    }
    setCancelling(false);
    setAsking(null);
    toast.success('Registration cancelled', 'Your seat has been given back.');
    onDone();
    if (isMockMode) return;

    void quietly(
      addNotification({
        userId: user.uid,
        title: 'Registration Cancelled',
        message: `Your registration for "${reg.eventTitle}" has been cancelled.`,
        type: 'WARNING',
        read: false,
        createdAt: new Date().toISOString(),
      })
    );
    // If part of a team, the server tells the leader or the teammates.
    if (reg.teamId) {
      void quietly(
        Promise.resolve(
          sendNotice({
            kind: 'TEAM_WITHDRAWN',
            event: { tenureId: reg.tenureId || DEFAULT_TENURE_ID, mainEventId: reg.mainEventId || DEFAULT_MAIN_EVENT_ID, eventId: reg.eventId, subEventId: reg.subEventId ?? null },
            registrationId: reg.id,
          })
        )
      );
    }
  };

  return { asking, ask: setAsking, cancelling, confirm };
}

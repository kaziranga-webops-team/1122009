'use client';

import { useState } from 'react';
import type { Registration, UserProfile } from '@/types/portal';
import { isMockMode } from '@/lib/core/firebase';
import { updateDoc, increment } from 'firebase/firestore';
import { getEventRef, getRegistrationRef, DEFAULT_TENURE_ID, DEFAULT_MAIN_EVENT_ID } from '@/lib/portal/firebase/paths';
import { mockStore } from '@/lib/portal/firebase/mockStore';
import type { useToast } from '@/components/portal/ui/Toast';

interface UseCancelRegistrationArgs {
  user: UserProfile | null;
  myRegistration: Registration | null;
  toast: ReturnType<typeof useToast>;
  fetchDetail: () => Promise<void>;
}

/** Cancelling the member's registration: the confirm dialog's state and the cancel itself. */
export function useCancelRegistration({ user, myRegistration, toast, fetchDetail }: UseCancelRegistrationArgs) {
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  const executeCancelRegistration = async () => {
    if (!user || !myRegistration) return;

    setIsCancelling(true);
    if (isMockMode) {
      mockStore.cancelRegistration(myRegistration.id, user.uid);
      setIsCancelling(false);
      setIsCancelModalOpen(false);
      toast.success('Registration cancelled', 'Your seat has been released.');
      fetchDetail();
    } else {
      try {
        const docRef = getRegistrationRef(
          myRegistration.tenureId || DEFAULT_TENURE_ID,
          myRegistration.mainEventId || DEFAULT_MAIN_EVENT_ID,
          myRegistration.eventId,
          myRegistration.subEventId,
          myRegistration.id
        );
        await updateDoc(docRef, { status: 'CANCELLED', updatedAt: new Date().toISOString() });

        const eventRef = getEventRef(
          myRegistration.tenureId || DEFAULT_TENURE_ID,
          myRegistration.mainEventId || DEFAULT_MAIN_EVENT_ID,
          myRegistration.eventId
        );
        await updateDoc(eventRef, { currentRegistrationCount: increment(-1) });

        setIsCancelling(false);
        setIsCancelModalOpen(false);
        toast.success('Registration cancelled', 'Your seat has been released.');
        fetchDetail();
      } catch (err) {
        console.error('Cancel registration error:', err);
        setIsCancelling(false);
        setIsCancelModalOpen(false);
        toast.error('Could not cancel', 'Please try again in a moment.');
      }
    }
  };

  return { isCancelModalOpen, setIsCancelModalOpen, isCancelling, executeCancelRegistration };
}

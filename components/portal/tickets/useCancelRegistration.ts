'use client';

import { useState } from 'react';
import { Registration, UserProfile } from '@/types/portal';
import { isMockMode, db } from '@/lib/core/firebase';
import { sendNotice } from '@/lib/portal/portalApi';
import { mockStore } from '@/lib/portal/firebase/mockStore';
import { updateDoc, doc, collection, setDoc, increment } from 'firebase/firestore';
import { getRegistrationRef, getEventRef, DEFAULT_TENURE_ID } from '@/lib/portal/firebase/paths';

/** Asks before cancelling a registration, then cancels it and tells whoever needs to know. */
export function useCancelRegistration(
  user: UserProfile | null,
  registrations: Registration[],
  fetchMyRegs: () => Promise<void>
) {
  const [cancelRegId, setCancelRegId] = useState<string | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

  const handleCancelRegistration = (registrationId: string) => {
    setCancelRegId(registrationId);
  };

  const executeCancelRegistration = async () => {
    if (!user || !cancelRegId) return;

    setIsCancelling(true);
    if (isMockMode) {
      mockStore.cancelRegistration(cancelRegId, user.uid);
      setIsCancelling(false);
      setCancelRegId(null);
      fetchMyRegs();
    } else {
      try {
        const reg = registrations.find(r => r.id === cancelRegId);
        if (!reg) throw new Error("Registration not found in state");
        const tenure = reg.tenureId || DEFAULT_TENURE_ID;
        const mainEvent = reg.mainEventId || 'communityDayAug26';

        const docRef = getRegistrationRef(tenure, mainEvent, reg.eventId, reg.subEventId, cancelRegId);
        await updateDoc(docRef, { status: 'CANCELLED', updatedAt: new Date().toISOString() });
        
        // Decrement the event's registration count
        const eventRef = getEventRef(tenure, mainEvent, reg.eventId);
        await updateDoc(eventRef, { currentRegistrationCount: increment(-1) });

        // 1. Notify user: Registration Cancelled
        const notifDoc = doc(collection(db, 'notifications'));
        await setDoc(notifDoc, {
          id: notifDoc.id,
          userId: user.uid,
          title: 'Registration Cancelled',
          message: `Your registration for "${reg.eventTitle}" has been cancelled.`,
          type: 'WARNING',
          read: false,
          createdAt: new Date().toISOString(),
        });

        // 2. If part of a team, the server tells the leader or the teammates.
        if (reg.teamId) {
          await sendNotice({
            kind: 'TEAM_WITHDRAWN',
            event: { tenureId: tenure, mainEventId: mainEvent, eventId: reg.eventId, subEventId: reg.subEventId ?? null },
            registrationId: cancelRegId,
          });
        }
        
        setIsCancelling(false);
        setCancelRegId(null);
        fetchMyRegs();
      } catch (err) {
        console.error('Cancel registration error:', err);
        setIsCancelling(false);
        setCancelRegId(null);
      }
    }
  };

  return { cancelRegId, setCancelRegId, isCancelling, handleCancelRegistration, executeCancelRegistration };
}

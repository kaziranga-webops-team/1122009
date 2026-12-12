'use client';

import type { UserProfile } from '@/types/portal';
import { isMockMode } from '@/lib/core/firebase';
import { mockStore } from '@/lib/portal/firebase/mockStore';
import type { RegistrationFormState } from './types';

/**
 * Adding and removing teammates by email. Each email is checked against the
 * house allocation sheet before it joins the list. Built on every render
 * (not a hook) so it can use the event and member once they are known.
 */
export function createTeammateHandlers(form: RegistrationFormState, user: UserProfile) {
  const {
    teammateInput, setTeammateInput,
    teammateEmails, setTeammateEmails,
    setTeammateError,
    setIsVerifyingEmail,
    maxTeamSize,
  } = form;

  const handleAddTeammate = async () => {
    const email = teammateInput.trim().toLowerCase();
    if (!email) return;

    // Check if valid email pattern
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setTeammateError('Please enter a valid email address.');
      return;
    }

    if (email === user?.email?.toLowerCase()) {
      setTeammateError('You cannot invite yourself.');
      return;
    }

    if (teammateEmails.includes(email)) {
      setTeammateError('This email has already been added.');
      return;
    }

    // Max team size check (initiator counts as 1 member)
    if (teammateEmails.length >= maxTeamSize - 1) {
      setTeammateError(`Maximum team size is ${maxTeamSize} (including you).`);
      return;
    }

    // Instant validation against the house allocation sheet
    setIsVerifyingEmail(true);
    setTeammateError(null);
    try {
      let isAllowed = false;
      let reason = '';
      if (isMockMode) {
        isAllowed = mockStore.isEmailAllowed(email);
      } else {
        const { getAuth } = await import('firebase/auth');
        const idToken = await getAuth().currentUser?.getIdToken();
        if (!idToken) {
          setTeammateError('Please sign in again to verify teammate emails.');
          setIsVerifyingEmail(false);
          return;
        }
        const res = await fetch(`/api/auth/check-member?email=${encodeURIComponent(email)}`, {
          headers: { Authorization: `Bearer ${idToken}` },
        });
        const checkData = await res.json().catch(() => null);
        isAllowed = Boolean(res.ok && checkData?.allowed);
        reason = checkData?.reason || '';
      }

      if (!isAllowed) {
        setTeammateError(reason || 'Either it is an invalid email or it is not an email associated with Kaziranga.');
        setIsVerifyingEmail(false);
        return;
      }

      setTeammateEmails([...teammateEmails, email]);
      setTeammateInput('');
    } catch (err) {
      console.error('Error verifying teammate email:', err);
      setTeammateError('Error verifying email. Please try again.');
    } finally {
      setIsVerifyingEmail(false);
    }
  };

  const handleRemoveTeammate = (email: string) => {
    setTeammateEmails(teammateEmails.filter(e => e !== email));
    setTeammateError(null);
  };

  return { handleAddTeammate, handleRemoveTeammate };
}

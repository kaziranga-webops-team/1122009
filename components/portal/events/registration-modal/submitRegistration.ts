'use client';

import type React from 'react';
import type { EventItem, Registration, UserProfile } from '@/types/portal';
import { registrationSchema } from '@/lib/portal/utils/schemas';
import { isMockMode, db } from '@/lib/core/firebase';
import { sendNotice } from '@/lib/portal/portalApi';
import { mockStore } from '@/lib/portal/firebase/mockStore';
import { setDoc, updateDoc, increment, doc, collection } from 'firebase/firestore';
import { getRegistrationRef, getEventRef, DEFAULT_TENURE_ID, DEFAULT_MAIN_EVENT_ID } from '@/lib/portal/firebase/paths';
import { isValidUrl, normalizeUrl } from '@/lib/portal/utils/urlValidation';
import type { RegistrationFormState, RegistrationResult } from './types';

interface FinalSubmitContext {
  form: RegistrationFormState;
  event: EventItem;
  user: UserProfile;
  existingRegistration?: Registration | null;
  joinTeamId?: string;
  joinInvitationId?: string;
  updateProfile: (data: Partial<UserProfile>) => Promise<void>;
  onClose: () => void;
  onSuccess?: (result?: RegistrationResult) => void;
}

/**
 * Saving the registration: a new one (with its notification, the seat count
 * and any team invites) or an edit of an existing one, then the profile.
 * Built on every render (not a hook) so it can use the event and member once
 * they are known.
 */
export function createFinalSubmit({
  form,
  event,
  user,
  existingRegistration,
  joinTeamId,
  joinInvitationId,
  updateProfile,
  onClose,
  onSuccess,
}: FinalSubmitContext) {
  const {
    phone, region, level, programme,
    customAnswers, submissionAnswers,
    setLoading, setError, setInviteResults,
    teamName, teammateEmails,
    isJoiningTeam, isInitiator,
  } = form;

  const handleFinalSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);
    setLoading(true);
    setInviteResults(null);
    let createdId: string | null = null;

    try {
      if (isInitiator && teammateEmails.length > 0) {
        if (!teamName.trim()) {
          setError('Team Name is required when registering as a team.');
          setLoading(false);
          return;
        }
        if (teamName.trim().length < 2) {
          setError('Team Name must be at least 2 characters.');
          setLoading(false);
          return;
        }
      }

      // Validate inputs
      const validated = registrationSchema.parse({
        eventId: event.id,
        phone,
        region,
        level,
        programme,
        submissionAnswers,
        ...(isJoiningTeam && { teamId: joinTeamId, teamRole: 'MEMBER', teamInvitationId: joinInvitationId }),
        ...(isInitiator && teammateEmails.length > 0 && { teammateEmails, teamName: teamName.trim() }),
      });

      // Validate custom questions
      if (event.customQuestions) {
        for (const q of event.customQuestions) {
          const answer = customAnswers[q.id];
          if (q.required) {
            if (!answer || (Array.isArray(answer) && answer.length === 0)) {
              setError(`Please answer the required question: "${q.question}"`);
              setLoading(false);
              return;
            }
          }
        }
      }

      // Validate submission if required during registration
      const isDuringReg = Array.isArray(event.submissionTiming) 
        ? event.submissionTiming.includes('DURING_REGISTRATION')
        : event.submissionTiming === 'DURING_REGISTRATION';
      
      if (event.requireSubmission && isDuringReg) {
        const duringReqs = (event.submissionRequirements || []).filter(
          (r) => (r.timing || 'DURING_REGISTRATION') === 'DURING_REGISTRATION'
        );
        for (const req of duringReqs) {
          const val = (submissionAnswers[req.id] || '').trim();
          if (req.required !== false && !val) {
            setError(`Please provide your submission for: ${req.label}`);
            setLoading(false);
            return;
          }
          if (req.type === 'LINK' && val && !isValidUrl(val)) {
            setError(`Please enter a valid web link (e.g. https://...) for: "${req.label}"`);
            setLoading(false);
            return;
          }
        }
      }

      const finalSubmissionAnswers: Record<string, string> = {};
      let hasSubmission = false;
      Object.entries(submissionAnswers).forEach(([k, v]) => {
        if (v && v.trim()) {
          const req = (event.submissionRequirements || []).find((r) => r.id === k);
          const normalized = req?.type === 'LINK' && isValidUrl(v.trim()) ? normalizeUrl(v.trim()) : v.trim();
          finalSubmissionAnswers[k] = normalized;
          hasSubmission = true;
        }
      });
      const submittedAt = hasSubmission ? (existingRegistration?.submittedAt || new Date().toISOString()) : null;

      if (isMockMode) {
        if (existingRegistration) {
          mockStore.updateRegistration(existingRegistration.id, user.uid, {
            phone: validated.phone,
            region: validated.region,
            level: validated.level,
            programme: validated.programme,
            customAnswers,
            submissionAnswers: finalSubmissionAnswers,
            submittedAt,
          });
        } else {
          const reg = mockStore.registerForEvent(event, user, {
            phone: validated.phone,
            region: validated.region,
            level: validated.level,
            programme: validated.programme,
            customAnswers,
            submissionAnswers: finalSubmissionAnswers,
            submittedAt,
            teamId: isJoiningTeam ? joinTeamId : undefined,
            teamRole: isJoiningTeam ? 'MEMBER' : isInitiator ? 'INITIATOR' : undefined,
            teamName: isInitiator && teamName.trim() ? teamName.trim() : undefined,
            teamInvitationId: isJoiningTeam ? joinInvitationId : undefined,
          });
          createdId = reg.id;

          // Send invitations if initiator
          if (isInitiator && teammateEmails.length > 0) {
            const created: string[] = [];
            const errors: string[] = [];
            for (const email of teammateEmails) {
              const result = mockStore.createTeamInvitation(user, event, reg.id, email);
              if (result.error) {
                errors.push(`${email}: ${result.error}`);
              } else {
                created.push(email);
              }
            }
            setInviteResults({ created, errors });
          }
        }
      } else {
        if (existingRegistration) {
          const regDocRef = getRegistrationRef(
            existingRegistration.tenureId || DEFAULT_TENURE_ID,
            existingRegistration.mainEventId || DEFAULT_MAIN_EVENT_ID,
            existingRegistration.eventId,
            existingRegistration.subEventId,
            existingRegistration.id
          );
          await updateDoc(regDocRef, {
            phoneSnapshot: validated.phone,
            regionSnapshot: validated.region,
            levelSnapshot: validated.level,
            programmeSnapshot: validated.programme,
            customAnswers,
            submissionAnswers: finalSubmissionAnswers,
            submittedAt,
            updatedAt: new Date().toISOString()
          });
        } else {
          // Real Firestore Registration
          const regId = 'reg_' + Date.now();
          createdId = regId;
          const regDocRef = getRegistrationRef(event.tenureId || DEFAULT_TENURE_ID, event.mainEventId || DEFAULT_MAIN_EVENT_ID, event.id, undefined, regId);

          const newRegistration: Record<string, any> = {
            id: regId,
            eventId: event.id,
            mainEventId: event.mainEventId || DEFAULT_MAIN_EVENT_ID,
            tenureId: event.tenureId || DEFAULT_TENURE_ID,
            eventTitle: event.name,
            communitySlug: event.communitySlug ?? null,
            userId: user.uid,
            nameSnapshot: user.name,
            emailSnapshot: user.email,
            phoneSnapshot: validated.phone,
            regionSnapshot: validated.region,
            levelSnapshot: validated.level,
            programmeSnapshot: validated.programme,
            registrationType: event.registrationType,
            status: 'CONFIRMED',
            customAnswers,
            submissionAnswers: finalSubmissionAnswers,
            submittedAt,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };

          // Add team fields
          if (isInitiator) {
            newRegistration.teamId = regId;
            newRegistration.teamRole = 'INITIATOR';
            if (teammateEmails.length > 0 && teamName.trim()) {
              newRegistration.teamName = teamName.trim();
            }
          }
          if (isJoiningTeam) {
            newRegistration.teamId = joinTeamId;
            newRegistration.teamRole = 'MEMBER';
            newRegistration.teamInvitationId = joinInvitationId;
          }

          await setDoc(regDocRef, newRegistration);

          // 1. Add Registration Successful notification
          const notifRef = doc(collection(db, 'notifications'));
          await setDoc(notifRef, {
            id: notifRef.id,
            userId: user.uid,
            title: 'Registration Successful',
            message: `You have successfully registered for "${event.name}".`,
            type: 'SUCCESS',
            linkUrl: `/dashboard/events/${event.id}`,
            read: false,
            createdAt: new Date().toISOString(),
          });

          // 2. Joining a team: the server tells the leader once it is complete.
          if (isJoiningTeam && joinTeamId) {
            await sendNotice({
              kind: 'TEAM_READY',
              event: {
                tenureId: event.tenureId || DEFAULT_TENURE_ID,
                mainEventId: event.mainEventId || DEFAULT_MAIN_EVENT_ID,
                eventId: event.id,
              },
              teamId: joinTeamId,
            });
          }

          // Update the event's current registration count
          const eventRef = getEventRef(event.tenureId || DEFAULT_TENURE_ID, event.mainEventId || DEFAULT_MAIN_EVENT_ID, event.id);
          await updateDoc(eventRef, {
            currentRegistrationCount: increment(1)
          });

          // Send team invitations via API
          if (isInitiator && teammateEmails.length > 0) {
            try {
              const { getAuth } = await import('firebase/auth');
              const authInstance = getAuth();
              const idToken = await authInstance.currentUser?.getIdToken();
              
              const res = await fetch('/api/team/invite', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${idToken}`,
                },
                body: JSON.stringify({
                  teammateEmails,
                  eventId: event.id,
                  mainEventId: event.mainEventId || DEFAULT_MAIN_EVENT_ID,
                  tenureId: event.tenureId || DEFAULT_TENURE_ID,
                  eventName: event.name,
                  teamRegistrationId: regId,
                  inviterName: user.name,
                }),
              });
              
              const data = await res.json();
              if (data.created || data.errors) {
                setInviteResults({ created: data.created || [], errors: data.errors || [] });
              }
            } catch (inviteErr: any) {
              console.error('Team invite error:', inviteErr);
              setInviteResults({ created: [], errors: ['Failed to send team invitations. You can invite teammates later from My Registrations.'] });
            }
          }
        }

        // Update editable user profile fields (region is synced from the house sheet)
        await updateProfile({
          phone: validated.phone,
          level: validated.level,
          programme: validated.programme,
        });
      }

      setLoading(false);
      
      onClose();
      onSuccess?.(
        createdId
          ? {
              registrationId: createdId,
              region: validated.region,
              teamName: isInitiator && teamName.trim() ? teamName.trim() : undefined,
              teammates: isInitiator ? teammateEmails : [],
            }
          : undefined
      );
    } catch (err: any) {
      setLoading(false);
      if (err.errors && err.errors[0]?.message) {
        setError(err.errors[0].message);
      } else {
        setError(err.message || 'Failed to submit registration');
      }
    }
  };

  return handleFinalSubmit;
}

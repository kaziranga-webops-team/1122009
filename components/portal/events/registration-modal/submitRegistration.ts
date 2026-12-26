'use client';

import type React from 'react';
import type { EventItem, Registration, UserProfile } from '@/types/portal';
import { registrationSchema } from '@/lib/portal/utils/schemas';
import { isMockMode } from '@/lib/core/mode';
import { sendNotice } from '@/lib/portal/portalApi';
import { mockStore } from '@/lib/portal/firebase/mockStore';
import { insertRegistration, updateRegistration } from '@/lib/portal/db/registrations';
import { addNotification } from '@/lib/portal/db/people';
import { accessToken } from '@/lib/supabase/browser';
import { DEFAULT_TENURE_ID, DEFAULT_MAIN_EVENT_ID } from '@/lib/portal/tenure';
import { isValidUrl, normalizeUrl } from '@/lib/portal/utils/urlValidation';
import type { RegistrationFormState, RegistrationResult } from './types';

/**
 * What follows a saved registration (its notice, the profile copy) must not
 * undo it: if one of these fails, the member is still registered, so the
 * failure is noted and the ticket shows.
 */
const quietly = (work: Promise<unknown>) => work.catch((e) => console.warn('After registering:', e));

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
    setLoading, setError,
    teamName, teammateEmails,
    isJoiningTeam, isInitiator,
  } = form;

  const handleFinalSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);
    setLoading(true);
    let createdId: string | null = null;
    let inviteProblems: string[] = [];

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
            inviteProblems = errors;
          }
        }
      } else {
        if (existingRegistration) {
          await updateRegistration(existingRegistration.id, {
            phoneSnapshot: validated.phone,
            regionSnapshot: validated.region,
            levelSnapshot: validated.level,
            programmeSnapshot: validated.programme,
            customAnswers,
            submissionAnswers: finalSubmissionAnswers,
            submittedAt,
          });
        } else {
          // Random, never the clock: two people can register in the same millisecond.
          const regId = `reg_${crypto.randomUUID()}`;
          createdId = regId;

          const newRegistration: Record<string, any> = {
            id: regId,
            eventId: event.id,
            mainEventId: event.mainEventId || DEFAULT_MAIN_EVENT_ID,
            tenureId: event.tenureId || DEFAULT_TENURE_ID,
            eventTitle: event.name,
            communitySlug: event.communitySlug ?? null,
            userId: user.uid,
            nameSnapshot: user.name,
            emailSnapshot: user.email.toLowerCase(),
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

          await insertRegistration(newRegistration as Registration);

          // 1. Add Registration Successful notification
          await quietly(addNotification({
            userId: user.uid,
            title: 'Registration Successful',
            message: `You have successfully registered for "${event.name}".`,
            type: 'SUCCESS',
            linkUrl: `/dashboard/events/${event.mainEventId || DEFAULT_MAIN_EVENT_ID}/subevents/${event.id}`,
            read: false,
            createdAt: new Date().toISOString(),
          }));

          // 2. Joining a team: the server tells the leader once it is complete.
          if (isJoiningTeam && joinTeamId) {
            await quietly(sendNotice({
              kind: 'TEAM_READY',
              event: {
                tenureId: event.tenureId || DEFAULT_TENURE_ID,
                mainEventId: event.mainEventId || DEFAULT_MAIN_EVENT_ID,
                eventId: event.id,
              },
              teamId: joinTeamId,
            }));
          }

          // The database counts the seat itself.

          // Send team invitations via API
          if (isInitiator && teammateEmails.length > 0) {
            try {
              const idToken = await accessToken();
              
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
                  teamRegistrationId: regId,
                }),
              });
              
              const data = await res.json();
              inviteProblems = data.errors?.length ? data.errors : res.ok ? [] : [data.error || 'The invitations were not sent. Send them again from My registrations.'];
            } catch (inviteErr: any) {
              console.error('Team invite error:', inviteErr);
              inviteProblems = ['The invitations were not sent. Send them again from My registrations.'];
            }
          }
        }

        // Update editable user profile fields (region is synced from the house sheet)
        // and the level they just confirmed counts for this term.
        await quietly(updateProfile({
          phone: validated.phone,
          level: validated.level,
          programme: validated.programme,
          levelConfirmedAt: new Date().toISOString(),
        }));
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
              inviteProblems,
            }
          : undefined
      );
    } catch (err: any) {
      setLoading(false);
      if (err.issues?.[0]?.message) {
        setError(err.issues[0].message);
      } else {
        setError(err.message || 'Failed to submit registration');
      }
    }
  };

  return handleFinalSubmit;
}

'use client';

import { useState, useEffect, useMemo } from 'react';
import type { EventItem, Registration, UserProfile } from '@/types/portal';
import { DEFAULT_LEVELS, DEFAULT_PROGRAMMES } from './constants';

interface UseRegistrationFormArgs {
  event: EventItem | null;
  user: UserProfile | null;
  existingRegistration?: Registration | null;
  isOpen: boolean;
  joinTeamId?: string;
  joinInvitationId?: string;
}

/**
 * The registration form's state: fields pre-filled from the profile (or the
 * registration being edited), the team being put together, and what follows
 * from the event (team or solo, which submissions are due now or later).
 */
export function useRegistrationForm({
  event,
  user,
  existingRegistration,
  isOpen,
  joinTeamId,
  joinInvitationId,
}: UseRegistrationFormArgs) {
  const [phone, setPhone] = useState('');
  const [region, setRegion] = useState('');
  const [level, setLevel] = useState('');
  const [programme, setProgramme] = useState('');
  const [customAnswers, setCustomAnswers] = useState<Record<string, any>>({});
  const [submissionAnswers, setSubmissionAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isReviewing, setIsReviewing] = useState(false);

  // Team state
  const [teamName, setTeamName] = useState('');
  const [teammateInput, setTeammateInput] = useState('');
  const [teammateEmails, setTeammateEmails] = useState<string[]>([]);
  const [teammateError, setTeammateError] = useState<string | null>(null);
  const [isVerifyingEmail, setIsVerifyingEmail] = useState(false);
  const [inviteResults, setInviteResults] = useState<{ created: string[]; errors: string[] } | null>(null);

  const isTeamEvent = event?.registrationType === 'TEAM';
  const isJoiningTeam = !!(joinTeamId && joinInvitationId);
  const isInitiator = isTeamEvent && !isJoiningTeam && !existingRegistration;
  const isEditModeInitiator = isTeamEvent && existingRegistration && existingRegistration.teamRole === 'INITIATOR';
  const maxTeamSize = event?.maximumTeamSize || 4;

  const duringSubmissionReqs = useMemo(() => {
    return (event?.submissionRequirements || []).filter(
      (r) => (r.timing || 'DURING_REGISTRATION') === 'DURING_REGISTRATION'
    );
  }, [event]);

  const afterSubmissionReqs = useMemo(() => {
    return (event?.submissionRequirements || []).filter(
      (r) => r.timing === 'AFTER_REGISTRATION'
    );
  }, [event]);

  const hasDuringSubmissions = useMemo(() => {
    if (!event?.requireSubmission) return false;
    const isDuring = Array.isArray(event.submissionTiming)
      ? event.submissionTiming.includes('DURING_REGISTRATION')
      : event.submissionTiming === 'DURING_REGISTRATION';
    return isDuring && duringSubmissionReqs.length > 0;
  }, [event, duringSubmissionReqs]);

  const hasAfterSubmissions = useMemo(() => {
    if (!event?.requireSubmission) return false;
    const isAfter = Array.isArray(event.submissionTiming)
      ? event.submissionTiming.includes('AFTER_REGISTRATION')
      : event.submissionTiming === 'AFTER_REGISTRATION';
    return isAfter && afterSubmissionReqs.length > 0;
  }, [event, afterSubmissionReqs]);

  const isProfileModified = useMemo(() => {
    if (!user) return false;

    const normalizePhone = (p?: string) => {
      if (!p) return '';
      const digits = p.replace(/\D/g, '');
      return digits.length >= 10 ? digits.slice(-10) : digits;
    };

    const normalizeText = (t?: string) => (t || '').trim().toLowerCase();

    const userPhone = normalizePhone(user.phone);
    const formPhone = normalizePhone(phone);

    const userLevel = normalizeText(user.level);
    const formLevel = normalizeText(level);

    const userProgramme = normalizeText(user.programme);
    const formProgramme = normalizeText(programme);

    return (
      formPhone !== userPhone ||
      formLevel !== userLevel ||
      formProgramme !== userProgramme
    );
  }, [user, phone, level, programme]);

  const availableLevels = useMemo(() => {
    const list = [...DEFAULT_LEVELS];
    if (user?.level && !list.includes(user.level)) list.push(user.level);
    if (existingRegistration?.levelSnapshot && !list.includes(existingRegistration.levelSnapshot)) {
      list.push(existingRegistration.levelSnapshot);
    }
    if (level && !list.includes(level)) list.push(level);
    return Array.from(new Set(list));
  }, [user?.level, existingRegistration?.levelSnapshot, level]);

  const availableProgrammes = useMemo(() => {
    const list = [...DEFAULT_PROGRAMMES];
    if (user?.programme && !list.includes(user.programme)) list.push(user.programme);
    if (existingRegistration?.programmeSnapshot && !list.includes(existingRegistration.programmeSnapshot)) {
      list.push(existingRegistration.programmeSnapshot);
    }
    if (programme && !list.includes(programme)) list.push(programme);
    return Array.from(new Set(list));
  }, [user?.programme, existingRegistration?.programmeSnapshot, programme]);

  useEffect(() => {
    if (existingRegistration) {
      setPhone(existingRegistration.phoneSnapshot || user?.phone || '');
      setRegion(existingRegistration.regionSnapshot || user?.region || user?.allocatedRegion || '');
      setLevel(existingRegistration.levelSnapshot || user?.level || '');
      setProgramme(existingRegistration.programmeSnapshot || user?.programme || '');
      if (existingRegistration.customAnswers) {
        setCustomAnswers(existingRegistration.customAnswers);
      }
      if (existingRegistration.submissionAnswers) {
        setSubmissionAnswers(existingRegistration.submissionAnswers);
      } else if (existingRegistration.submissionContent) {
        setSubmissionAnswers({ legacy: existingRegistration.submissionContent });
      }
    } else if (user) {
      setPhone(user.phone || '');
      setRegion(user.region || user.allocatedRegion || '');
      setLevel(user.level || '');
      setProgramme(user.programme || '');
      setSubmissionAnswers({});
    }
    // Reset team state when modal opens
    if (existingRegistration?.teamName) {
      setTeamName(existingRegistration.teamName);
    } else {
      setTeamName('');
    }
    setTeammateEmails([]);
    setTeammateInput('');
    setTeammateError(null);
    setInviteResults(null);
    setIsReviewing(false);
    setError(null);
  }, [user, existingRegistration, isOpen]);

  return {
    phone, setPhone,
    region, setRegion,
    level, setLevel,
    programme, setProgramme,
    customAnswers, setCustomAnswers,
    submissionAnswers, setSubmissionAnswers,
    loading, setLoading,
    error, setError,
    isReviewing, setIsReviewing,
    teamName, setTeamName,
    teammateInput, setTeammateInput,
    teammateEmails, setTeammateEmails,
    teammateError, setTeammateError,
    isVerifyingEmail, setIsVerifyingEmail,
    inviteResults, setInviteResults,
    isTeamEvent,
    isJoiningTeam,
    isInitiator,
    isEditModeInitiator,
    maxTeamSize,
    duringSubmissionReqs,
    afterSubmissionReqs,
    hasDuringSubmissions,
    hasAfterSubmissions,
    isProfileModified,
    availableLevels,
    availableProgrammes,
  };
}

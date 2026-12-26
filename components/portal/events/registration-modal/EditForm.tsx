'use client';

import React, { useState } from 'react';
import type { EventItem, Registration, UserProfile } from '@/types/portal';
import { Users } from 'lucide-react';
import { TeamStatusPanel } from '@/components/portal/events/TeamStatusPanel';
import type { RegistrationFormState } from './types';
import { ProfileFields } from './ProfileFields';
import { CustomQuestionsFields } from './CustomQuestionsFields';
import { DuringSubmissionFields } from './DuringSubmissionFields';
import { TeammateInviteSection } from './TeammateInviteSection';
import { RulebookCard } from '@/components/portal/events/RulebookCard';

interface EditFormProps {
  /** For the Register button, which sits outside the form in the sheet's footer. */
  id: string;
  form: RegistrationFormState;
  event: EventItem;
  user: UserProfile;
  existingRegistration?: Registration | null;
  handleProceedToReview: (e: React.FormEvent) => void;
  handleAddTeammate: () => Promise<void>;
  handleRemoveTeammate: (email: string) => void;
}

/** The one-step registration form: details, questions, entries, teammates, then save. */
export function EditForm({
  id,
  form,
  event,
  user,
  existingRegistration,
  handleProceedToReview,
  handleAddTeammate,
  handleRemoveTeammate,
}: EditFormProps) {
  const { isJoiningTeam, isInitiator, hasDuringSubmissions } = form;
  // A new registration asks for a tick that the rulebook was read.
  const [rulebookRead, setRulebookRead] = useState(false);

  return (
    <form id={id} onSubmit={handleProceedToReview} className="space-y-5">
      {/* Team Join Banner */}
      {isJoiningTeam && (
        <p className="flex items-start gap-2.5 text-[0.9375rem] leading-relaxed text-ink-muted">
          <Users className="mt-1 h-4 w-4 shrink-0 text-brand" aria-hidden />
          Your team leader has set up the team. Check your own details and you&rsquo;re in.
        </p>
      )}

      {/* Existing Team Status for Edit Mode */}
      {existingRegistration?.teamRole && (
        <TeamStatusPanel registration={existingRegistration} event={event} />
      )}

      {/* The rulebook first, so it is read before anything is filled in. */}
      {event.rulebookUrl && (
        <RulebookCard
          href={event.rulebookUrl}
          slim
          confirm={existingRegistration ? undefined : { checked: rulebookRead, onChange: setRulebookRead }}
        />
      )}

      <ProfileFields form={form} user={user} />

      {/* Custom Questions Section */}
      {event.customQuestions && event.customQuestions.length > 0 && (
        <CustomQuestionsFields form={form} questions={event.customQuestions} />
      )}

      {/* Project Submissions Section (During Registration) */}
      {event.requireSubmission && hasDuringSubmissions && (
        <DuringSubmissionFields form={form} event={event} />
      )}

      {/* ======== TEAM MEMBER INVITATION SECTION ======== */}
      {isInitiator && !existingRegistration && (
        <TeammateInviteSection
          form={form}
          handleAddTeammate={handleAddTeammate}
          handleRemoveTeammate={handleRemoveTeammate}
        />
      )}
    </form>
  );
}

'use client';

import React, { useState } from 'react';
import type { EventItem, Registration, UserProfile } from '@/types/portal';
import { Button } from '@/components/portal/ui/Button';
import { Users } from 'lucide-react';
import { TeamStatusPanel } from '@/components/portal/events/TeamStatusPanel';
import type { RegistrationFormState } from './types';
import { ProfileFields } from './ProfileFields';
import { CustomQuestionsFields } from './CustomQuestionsFields';
import { DuringSubmissionFields } from './DuringSubmissionFields';
import { TeammateInviteSection } from './TeammateInviteSection';
import { RulebookCard } from '@/components/portal/events/RulebookCard';

interface EditFormProps {
  form: RegistrationFormState;
  event: EventItem;
  user: UserProfile;
  existingRegistration?: Registration | null;
  onClose: () => void;
  handleProceedToReview: (e: React.FormEvent) => void;
  handleAddTeammate: () => Promise<void>;
  handleRemoveTeammate: (email: string) => void;
}

/** The one-step registration form: details, questions, entries, teammates, then save. */
export function EditForm({
  form,
  event,
  user,
  existingRegistration,
  onClose,
  handleProceedToReview,
  handleAddTeammate,
  handleRemoveTeammate,
}: EditFormProps) {
  const { loading, teammateEmails, isJoiningTeam, isInitiator, hasDuringSubmissions } = form;
  // A new registration asks for a tick that the rulebook was read.
  const [rulebookRead, setRulebookRead] = useState(false);

  return (
    <form onSubmit={handleProceedToReview} className="space-y-4">
      {/* Team Join Banner */}
      {isJoiningTeam && (
        <div className="p-3 rounded-xl bg-signal-info/10 border border-signal-info/25 text-caption text-signal-info flex items-start gap-2">
          <Users className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold">Joining an existing team</div>
            <div className="text-caption mt-0.5 text-signal-info">
              Team information has been provided by the team initiator. Please complete your individual registration details below.
            </div>
          </div>
        </div>
      )}

      {/* Existing Team Status for Edit Mode */}
      {existingRegistration?.teamRole && (
        <div className="mb-4">
          <TeamStatusPanel registration={existingRegistration} event={event} />
        </div>
      )}

      {/* The rulebook first, so it is read before anything is filled in. */}
      {event.rulebookUrl && (
        <RulebookCard
          href={event.rulebookUrl}
          confirm={existingRegistration ? undefined : { checked: rulebookRead, onChange: setRulebookRead }}
        />
      )}

      {/* Who is registering: one quiet line, not a box. */}
      <p className="text-caption text-ink-muted">
        Registering as <span className="font-semibold text-ink">{user.name}</span> · {user.email}
      </p>

      {/* Editable Registration / Profile Details */}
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

      {/* Buttons */}
      <div className="flex items-center justify-end gap-3 pt-4 border-t border-hairline">
        <Button type="button" variant="ghost" onClick={onClose} disabled={loading}>
          Not now
        </Button>
        <Button type="submit" variant="accent" size="lg" isLoading={loading}>
          {existingRegistration
            ? 'Save changes'
            : isJoiningTeam
              ? 'Join the team'
              : isInitiator && teammateEmails.length > 0
                ? 'Register and invite'
                : 'Confirm registration'}
        </Button>
      </div>
    </form>
  );
}

'use client';

import React, { useId } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Modal } from '@/components/portal/ui/Modal';
import { Button } from '@/components/portal/ui/Button';
import { PosterImage } from '@/components/portal/events/PosterImage';
import { placeOf } from '@/components/portal/tickets/ticketInfo';
import { formatDateWith } from '@/lib/portal/utils/safeDate';
import { AlertCircle } from 'lucide-react';
import type { RegistrationModalProps } from './types';
import { useRegistrationForm } from './useRegistrationForm';
import { createTeammateHandlers } from './teammateHandlers';
import { createProceedToReview } from './proceedToReview';
import { createFinalSubmit } from './submitRegistration';
import { ReviewView } from './ReviewView';
import { EditForm } from './EditForm';

export type { RegistrationResult } from './types';

const WHEN = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

export const RegistrationModal: React.FC<RegistrationModalProps> = ({
  event,
  existingRegistration,
  isOpen,
  onClose,
  onSuccess,
  joinTeamId,
  joinInvitationId,
}) => {
  const { user, updateProfile } = useAuth();

  const form = useRegistrationForm({
    event,
    user,
    existingRegistration,
    isOpen,
    joinTeamId,
    joinInvitationId,
  });
  const { error, loading, isReviewing, isJoiningTeam, isInitiator, teammateEmails } = form;
  // The button stays in view under the form, so it names the form it sends.
  const formId = useId();

  if (!event || !user) return null;

  const { handleAddTeammate, handleRemoveTeammate } = createTeammateHandlers(form, user);

  const handleFinalSubmit = createFinalSubmit({
    form,
    event,
    user,
    existingRegistration,
    joinTeamId,
    joinInvitationId,
    updateProfile,
    onClose,
    onSuccess,
  });

  const handleProceedToReview = createProceedToReview(form, event, handleFinalSubmit);

  const getModalTitle = () => {
    if (isReviewing) return "Review Registration";
    if (existingRegistration) return "Edit your registration";
    if (isJoiningTeam) return "Join the team";
    return `Register for ${event.name}`;
  };
  const named = !isReviewing && !existingRegistration && !isJoiningTeam;
  const when = formatDateWith(WHEN, event.startDateTime);

  const errorNote = error && (
    <p role="alert" className="flex items-start gap-2 text-[0.9375rem] leading-snug text-signal-danger">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <span>{error}</span>
    </p>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={getModalTitle()}
      subtitle={named ? [when, placeOf(event)].filter(Boolean).join(' · ') : event.name}
      lead={
        <span className="relative block h-[4.5rem] w-[3.6rem] shrink-0 overflow-hidden rounded-[8px]">
          <PosterImage src={event.coverImageUrl} width={160} />
        </span>
      }
      maxWidth="lg"
      footer={
        !isReviewing && (
          <div className="w-full space-y-3">
            {errorNote}
            <div className="flex items-center justify-end gap-3">
              <Button type="button" variant="ghost" onClick={onClose} disabled={loading}>
                Not now
              </Button>
              <Button type="submit" form={formId} size="lg" isLoading={loading} className="max-sm:flex-1">
                {existingRegistration
                  ? 'Save changes'
                  : isJoiningTeam
                    ? 'Join the team'
                    : isInitiator && teammateEmails.length > 0
                      ? 'Register and invite'
                      : 'Register'}
              </Button>
            </div>
          </div>
        )
      }
    >
      {isReviewing && errorNote && <div className="mb-4">{errorNote}</div>}

      {isReviewing ? (
        /* ======== REVIEW VIEW ======== */
        <ReviewView
          form={form}
          event={event}
          user={user}
          existingRegistration={existingRegistration}
          handleFinalSubmit={handleFinalSubmit}
        />
      ) : (
        /* ======== EDIT FORM ======== */
        <EditForm
          id={formId}
          form={form}
          event={event}
          user={user}
          existingRegistration={existingRegistration}
          handleProceedToReview={handleProceedToReview}
          handleAddTeammate={handleAddTeammate}
          handleRemoveTeammate={handleRemoveTeammate}
        />
      )}
    </Modal>
  );
};

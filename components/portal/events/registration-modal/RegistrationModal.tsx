'use client';

import React, { useEffect, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Modal } from '@/components/portal/ui/Modal';
import { AlertCircle } from 'lucide-react';
import type { RegistrationModalProps } from './types';
import { useRegistrationForm } from './useRegistrationForm';
import { createTeammateHandlers } from './teammateHandlers';
import { createProceedToReview } from './proceedToReview';
import { createFinalSubmit } from './submitRegistration';
import { ReviewView } from './ReviewView';
import { EditForm } from './EditForm';

export type { RegistrationResult } from './types';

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
  const { error, isReviewing, isTeamEvent, isJoiningTeam } = form;

  // The message sits above the form and the button below it: on a phone the
  // two are a screen apart, so bring the message to the person.
  const errorRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (error) errorRef.current?.scrollIntoView({ block: 'center' });
  }, [error]);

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
    if (existingRegistration) return "Edit Registration";
    if (isJoiningTeam) return "Join Team — Complete Registration";
    if (isTeamEvent) return "Team Registration";
    return "Event Registration";
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={getModalTitle()}
      subtitle={event.name}
      maxWidth="lg"
    >


      {error && (
        <div ref={errorRef} role="alert" className="p-3.5 mb-4 rounded-xl bg-signal-danger/10 border border-signal-danger/25 text-signal-danger text-caption flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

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
          form={form}
          event={event}
          user={user}
          existingRegistration={existingRegistration}
          onClose={onClose}
          handleProceedToReview={handleProceedToReview}
          handleAddTeammate={handleAddTeammate}
          handleRemoveTeammate={handleRemoveTeammate}
        />
      )}
    </Modal>
  );
};

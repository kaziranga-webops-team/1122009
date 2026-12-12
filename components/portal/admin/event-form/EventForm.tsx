'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2 } from 'lucide-react';
import { setDoc, doc } from 'firebase/firestore';
import { isMockMode } from '@/lib/core/firebase';
import { getMainEventsCollectionRef, DEFAULT_TENURE_ID } from '@/lib/portal/firebase/paths';
import { Button } from '@/components/portal/ui/Button';
import { EventFormProps } from './types';
import { slugify } from './utils';
import { useEventFormState } from './useEventFormState';
import { useCustomQuestions } from './useCustomQuestions';
import { useSubmissionsState } from './useSubmissionsState';
import { useGuestsState } from './useGuestsState';
import { useQuillTooltips } from './useQuillTooltips';
import { usePreviewScrollLock } from './usePreviewScrollLock';
import { useEventGroups } from './useEventGroups';
import { useAutoFields } from './useAutoFields';
import { useUniquenessChecks } from './useUniquenessChecks';
import { validateEventForm } from './validateEventForm';
import { ParentEventSection } from './ParentEventSection';
import { GeneralDetailsSection } from './GeneralDetailsSection';
import { ScheduleSection } from './ScheduleSection';
import { MediaSection } from './MediaSection';
import { SubmissionsSection } from './SubmissionsSection';
import { GuestsSection } from './GuestsSection';
import { QuestionsSection } from './QuestionsSection';
import { EventPreview } from './EventPreview';

export const EventForm: React.FC<EventFormProps> = ({
  initialData,
  onSubmit,
  isLoading = false,
}) => {
  const form = useEventFormState(initialData);
  const questions = useCustomQuestions(initialData);
  const submissions = useSubmissionsState(initialData);
  const guestsState = useGuestsState(initialData);

  const router = useRouter();

  // Effects run in this order, as they did when they all lived in one component.
  useQuillTooltips();
  usePreviewScrollLock(form.showPreviewModal);
  useEventGroups(form, initialData);
  useAutoFields(form, initialData);
  useUniquenessChecks(form, initialData);

  const {
    status,
    setError,
    validatedPayload,
    setValidatedPayload,
    showPreviewModal,
    setShowPreviewModal,
    showNewMegaEventInput,
    newMegaEventName,
    newMegaEventDescription,
    newMegaEventCoverImage,
  } = form;

  const validateForm = () =>
    validateEventForm({ form, submissions, questions, guestsState, initialData });

  const handleOpenPreview = (e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    const payload = validateForm();
    if (payload) {
      setValidatedPayload(payload);
      setShowPreviewModal(true);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleConfirmSubmit = async () => {
    if (!validatedPayload) return;
    if (!status) {
      setError('Please select an event status before saving.');
      return;
    }
    try {
      if (showNewMegaEventInput && newMegaEventName.trim() && !isMockMode) {
        const generatedId = slugify(newMegaEventName);
        const mainEventRef = doc(getMainEventsCollectionRef(DEFAULT_TENURE_ID), generatedId);
        await setDoc(mainEventRef, {
          id: generatedId,
          tenureId: DEFAULT_TENURE_ID,
          name: newMegaEventName,
          description: newMegaEventDescription,
          coverImageUrl: newMegaEventCoverImage || null,
          status: 'PUBLISHED',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      }
      await onSubmit({ ...validatedPayload, status } as any);
      setShowPreviewModal(false);
    } catch (err: any) {
      setError(err.message || 'Failed to save event');
      setShowPreviewModal(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleOpenPreview();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Parent Event Selection */}
      <ParentEventSection form={form} />

      {/* Basic Event Information */}
      <GeneralDetailsSection form={form} />

      {/* Schedule & Deadlines */}
      <ScheduleSection form={form} />

      {/* Media & Links */}
      <MediaSection form={form} />

      {/* Submissions Configuration */}
      <SubmissionsSection form={form} submissions={submissions} />

      {/* Guests & Speakers Section */}
      <GuestsSection guestsState={guestsState} />

      {/* Custom Questions Builder */}
      <QuestionsSection questions={questions} />

      {/* Actions stay reachable — this form is far taller than a viewport. */}
      <div
        className="sticky bottom-0 z-20 -mx-5 sm:-mx-6 -mb-5 sm:-mb-6 px-5 sm:px-6 py-4
          bg-surface-raised/92 backdrop-blur-xl border-t border-hairline
          rounded-b-2xl
          flex flex-wrap items-center justify-between gap-3"
      >
        <Button
          type="button"
          variant="ghost"
          size="lg"
          onClick={() => router.back()}
          disabled={isLoading}
        >
          Cancel
        </Button>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          leftIcon={<CheckCircle2 className="w-4 h-4" />}
          isLoading={isLoading}
        >
          Review &amp; save
        </Button>
      </div>

      {/* Live Event Preview Modal */}
      {showPreviewModal && validatedPayload && (
        <EventPreview
          form={form}
          isLoading={isLoading}
          isEditing={!!initialData?.id}
          onConfirm={handleConfirmSubmit}
        />
      )}
    </form>
  );
};

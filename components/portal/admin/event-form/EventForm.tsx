'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2 } from 'lucide-react';
import { setDoc, doc } from 'firebase/firestore';
import { isMockMode } from '@/lib/core/firebase';
import { getMainEventsCollectionRef, DEFAULT_TENURE_ID } from '@/lib/portal/firebase/paths';
import { Button } from '@/components/portal/ui/Button';
import { FormJumpBar } from '@/components/portal/admin/FormJumpBar';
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
      <FormJumpBar
        parts={[
          { id: 'ef-festival', label: 'Festival' },
          { id: 'ef-about', label: 'About' },
          { id: 'ef-when', label: 'When' },
          { id: 'ef-poster', label: 'Poster' },
          { id: 'ef-entries', label: 'Entries' },
          { id: 'ef-guests', label: 'Guests' },
          { id: 'ef-questions', label: 'Questions' },
        ]}
      />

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

      {/* Actions stay reachable: this form is far taller than a screen. On
          phones the bar floats just above the tab bar, one line: a quiet
          Cancel and a wide primary button in thumb reach. */}
      <div
        className="sticky bottom-[calc(env(safe-area-inset-bottom)+5.25rem)] z-20 flex items-center gap-2
          rounded-[16px] border border-hairline bg-surface-raised/95 p-2 backdrop-blur-xl
          md:bottom-0 md:-mx-6 md:-mb-6 md:rounded-none md:rounded-b-[16px] md:border-x-0 md:border-b-0 md:px-6 md:py-4"
      >
        <button
          type="button"
          onClick={() => router.back()}
          disabled={isLoading}
          className="h-11 shrink-0 rounded-[8px] px-4 text-[0.875rem] font-semibold text-ink-muted hover:bg-surface-sunken hover:text-ink disabled:opacity-50"
        >
          Cancel
        </button>
        <Button
          type="submit"
          variant="primary"
          size="lg"
          className="flex-1 md:ml-auto md:flex-none"
          leftIcon={<CheckCircle2 className="w-4 h-4" />}
          isLoading={isLoading}
        >
          Preview and save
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

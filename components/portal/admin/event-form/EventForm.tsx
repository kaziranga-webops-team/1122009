'use client';

import React, { useRef } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2 } from 'lucide-react';
import { isMockMode } from '@/lib/core/mode';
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
import { RegisterWithSection } from './RegisterWithSection';
import { MediaSection } from './MediaSection';
import { SubmissionsSection } from './SubmissionsSection';
import { GuestsSection } from './GuestsSection';
import { QuestionsSection } from './QuestionsSection';
import { EventPreview } from './EventPreview';
import { insertMainEvent } from '@/lib/portal/db/events';
import { DEFAULT_TENURE_ID } from '@/lib/portal/tenure';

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

  const errorRef = useRef<HTMLDivElement>(null);
  // Bring the reason into view (it renders on the next frame).
  const showError = () => requestAnimationFrame(() => errorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }));

  const {
    status,
    error,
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
      showError();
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
        await insertMainEvent({
          id: generatedId,
          tenureId: DEFAULT_TENURE_ID,
          name: newMegaEventName,
          description: newMegaEventDescription,
          coverImageUrl: newMegaEventCoverImage || null,
          status: 'PUBLISHED',
        });
      }
      await onSubmit({ ...validatedPayload, status } as any);
      setShowPreviewModal(false);
    } catch (err: any) {
      setError(err.message || 'Could not save the event. Try again.');
      setShowPreviewModal(false);
      showError();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleOpenPreview();
  };

  // A required field left empty: instead of the browser's small bubble (easy
  // to miss on a phone, far up the page), say which field in the box at the
  // top, then take the person to it. Only the first empty field speaks.
  const handleInvalid = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const field = e.target as HTMLInputElement;
    if (field !== field.form?.querySelector(':invalid')) return;
    // The field's name as it reads on screen: its own label, else the nearest
    // label above it (most of this form's labels aren't wired to their field).
    let near: string | undefined;
    for (let p = field.parentElement, i = 0; p && i < 4 && !near; p = p.parentElement, i++) {
      const l = p.querySelector('label');
      if (l && !l.contains(field)) near = l.innerText;
    }
    const label = (field.labels?.[0]?.innerText || near || field.getAttribute('aria-label') || field.placeholder || 'a required field').replace(/\*/g, '').trim();
    setError(field.validity.valueMissing ? `Fill in “${label}” to continue.` : `Check “${label}”: ${field.validationMessage}`);
    requestAnimationFrame(() => {
      field.scrollIntoView({ behavior: 'smooth', block: 'center' });
      field.focus({ preventScroll: true });
    });
  };

  return (
    <form onSubmit={handleSubmit} onInvalidCapture={handleInvalid} className="space-y-6">
      <FormJumpBar
        parts={[
          { id: 'ef-festival', label: 'Festival' },
          { id: 'ef-about', label: 'About' },
          { id: 'ef-when', label: 'When' },
          { id: 'ef-register', label: 'Registering' },
          { id: 'ef-poster', label: 'Poster' },
          // A Google Form asks for entries and extra answers itself.
          ...(form.useGoogleForm ? [] : [{ id: 'ef-entries', label: 'Entries' }]),
          { id: 'ef-guests', label: 'Guests' },
          ...(form.useGoogleForm ? [] : [{ id: 'ef-questions', label: 'Questions' }]),
        ]}
      />

      {/* Why the form could not go on, said plainly where it can be seen
          (it used to be set and never shown, so the button seemed dead). */}
      {error && (
        <div ref={errorRef} role="alert" className="scroll-mt-24 rounded-[12px] border border-signal-danger/30 bg-signal-danger/10 px-4 py-3 text-[0.9rem] font-semibold text-signal-danger">
          {error}
        </div>
      )}

      {/* Parent Event Selection */}
      <ParentEventSection form={form} />

      {/* Basic Event Information */}
      <GeneralDetailsSection form={form} />

      {/* Schedule & Deadlines */}
      <ScheduleSection form={form} />

      {/* Our own form, or a Google Form */}
      <RegisterWithSection form={form} registered={Number(initialData?.currentRegistrationCount) || 0} />

      {/* Media & Links */}
      <MediaSection form={form} />

      {/* Submissions Configuration */}
      {!form.useGoogleForm && <SubmissionsSection form={form} submissions={submissions} />}

      {/* Guests & Speakers Section */}
      <GuestsSection guestsState={guestsState} />

      {/* Custom Questions Builder */}
      {!form.useGoogleForm && <QuestionsSection questions={questions} />}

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

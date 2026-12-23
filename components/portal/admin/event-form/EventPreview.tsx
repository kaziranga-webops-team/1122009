'use client';

import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { sanitizeHtml } from '@/lib/core/safeHtml';
import { ArrowLeft, CheckCircle2, ExternalLink, FileText, Link as LinkIcon, UploadCloud } from 'lucide-react';
import { Button } from '@/components/portal/ui/Button';
import { Card } from '@/components/portal/ui/Card';
import { EventStatusBadge } from '@/components/portal/events/EventStatusBadge';
import { getOptimizedImageUrl } from '@/lib/portal/utils/imageFormatter';
import type { EventFormState } from './useEventFormState';
import { PreviewGuests } from './PreviewGuests';
import { PreviewQuestions } from './PreviewQuestions';
import { PreviewSidebar } from './PreviewSidebar';

interface EventPreviewProps {
  form: EventFormState;
  isLoading: boolean;
  isEditing: boolean;
  onConfirm: () => void;
}

/**
 * The event page as members will see it, before it is saved: a page of its
 * own over the whole screen (drawn at the end of the page, so the form's
 * slide-in can't pin it between the top bar and the phone's tab bar). A
 * slim header with the way back and the status, the event in the middle,
 * and the save bar fixed to the bottom of the screen, always in reach.
 */
export function EventPreview({ form, isLoading, isEditing, onConfirm }: EventPreviewProps) {
  const {
    validatedPayload,
    setShowPreviewModal,
    showNewMegaEventInput,
    newMegaEventName,
    newMegaEventDescription,
    newMegaEventCoverImage,
    status,
  } = form;
  const close = () => setShowPreviewModal(false);
  const closeRef = useRef(close);
  closeRef.current = close;

  // Escape goes back to editing (the page behind is held still by the form).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (typeof document === 'undefined') return null;
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Preview of the event" className="ed-layer fixed inset-0 z-[80] flex flex-col bg-surface">
      {/* the header: back, what this is, and the status it will have */}
      <header className="flex shrink-0 items-center gap-2 border-b border-hairline bg-surface-raised px-2 pb-2 pt-[max(env(safe-area-inset-top),0.5rem)] sm:px-4">
        <button
          type="button"
          onClick={close}
          aria-label="Back to editing"
          className="grid h-11 w-11 shrink-0 place-items-center rounded-[10px] text-ink hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden />
        </button>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-[1.1rem] font-bold leading-tight text-ink">Preview</h2>
          <p className="truncate text-caption text-ink-muted">How members will see this event</p>
        </div>
        <EventStatusBadge status={validatedPayload.status} registrationDeadline={validatedPayload.registrationDeadline} />
      </header>

      <div data-lenis-prevent className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto max-w-4xl">
        {/* the event, as members will see it */}
        <div className="space-y-6 p-4 sm:p-6">
          {showNewMegaEventInput && newMegaEventName.trim() && (
            <div className="space-y-3">
              <h3 className="text-micro font-semibold font-display text-accent pl-1">
                New Mega Event Preview
              </h3>
              <div className="relative rounded-2xl overflow-hidden bg-surface-sunken shadow-md h-32 sm:h-40 border-2 border-accent/40">
                <img
                  src={
                    getOptimizedImageUrl(newMegaEventCoverImage) ||
                    'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=800&auto=format&fit=crop&q=80'
                  }
                  alt={newMegaEventName}
                  className="w-full h-full object-cover opacity-60 mix-blend-overlay"
                />
                <div className="absolute inset-0 bg-linear-to-t from-stage via-stage/60 to-transparent" />
                <div className="absolute inset-0 p-4 sm:p-5 flex flex-col justify-end">
                  <div className="inline-flex items-center gap-2 mb-2">
                    <span className="px-2 py-0.5 rounded-md bg-accent-soft text-accent border border-accent/40 text-micro font-bold uppercase tracking-wider font-display">
                      Mega Event Collection
                    </span>
                  </div>
                  <h2 className="text-lg sm:text-2xl font-black font-display text-ink-invert leading-tight">
                    {newMegaEventName}
                  </h2>
                  {newMegaEventDescription && (
                    <p className="text-caption text-ink-invert/70 mt-1 line-clamp-1">
                      {newMegaEventDescription}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-center justify-center -my-2 relative z-10">
                <div className="bg-surface-sunken rounded-full p-1 border border-hairline shadow-sm">
                  <LinkIcon className="w-4 h-4 text-ink-faint" />
                </div>
              </div>
            </div>
          )}

          {/* Sub-Event Preview Header */}
          {showNewMegaEventInput && newMegaEventName.trim() && (
            <h3 className="text-micro font-semibold font-display text-ink-muted pl-1 mt-6">
              Sub-Event Preview
            </h3>
          )}

          {/* Hero Banner */}
          <div className="relative rounded-2xl overflow-hidden bg-surface-sunken border border-hairline shadow-lg h-56 sm:h-72">
            <img
              src={
                getOptimizedImageUrl(validatedPayload.coverImageUrl) ||
                'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=800&auto=format&fit=crop&q=80'
              }
              alt={validatedPayload.name}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-linear-to-t from-stage via-stage/60 to-transparent" />

            <div className="absolute bottom-5 left-5 right-5 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-lg bg-black/60 backdrop-blur-sm text-white text-caption font-bold border border-white/20 font-display">
                  {Array.isArray(validatedPayload.category)
                    ? validatedPayload.category.join(', ')
                    : validatedPayload.category}
                </span>
                <span className="px-3 py-1 rounded-lg bg-surface-sunken backdrop-blur-sm text-accent text-caption font-bold border border-accent/40">
                  Position #{validatedPayload.displayOrder}
                </span>
              </div>
              <h1 className="text-xl sm:text-3xl font-display font-black text-ink-invert leading-tight">
                {validatedPayload.name}
              </h1>
              <p className="text-caption text-ink-invert/80 font-mono">
                URL: /events/{validatedPayload.mainEventId}/subevents/{validatedPayload.slug}
              </p>
            </div>
          </div>

          {/* 2-Column Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Left 2 Cols: Main Information */}
            <div className="md:col-span-2 space-y-6">
              {/* Description Box */}
              <Card className="p-5 space-y-3">
                <h3 className="ed-subhead text-ink">
                  About the event
                </h3>
                <div
                  className="text-caption sm:text-sm text-ink leading-relaxed break-words overflow-x-auto prose prose-sm dark:prose-invert max-w-none"
                  dangerouslySetInnerHTML={{ __html: typeof window === 'undefined' ? '' : sanitizeHtml(validatedPayload.description || '') }}
                />

                {validatedPayload.rulebookUrl && (
                  <div className="pt-3 border-t border-hairline">
                    <a
                      href={validatedPayload.rulebookUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-surface-sunken text-ink text-caption font-bold hover:bg-surface-sunken transition-colors border border-hairline"
                    >
                      <FileText className="w-3.5 h-3.5 text-brand" />
                      <span>Official Rulebook PDF</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}
              </Card>

              {/* Distinguished Guests / Speakers Preview */}
              {validatedPayload.hasGuests &&
                validatedPayload.guests &&
                validatedPayload.guests.length > 0 && (
                  <PreviewGuests guests={validatedPayload.guests} />
                )}

              {/* Project Deliverable / Submission Preview */}
              {validatedPayload.requireSubmission && (
                <Card className="p-5 space-y-3 border-signal-live/30 bg-signal-live/10">
                  <div className="flex items-center gap-2">
                    <UploadCloud className="w-4 h-4 text-signal-live" />
                    <h3 className="text-sm font-bold font-display text-signal-live">
                      Project Submission Required (
                      {validatedPayload.submissionType === 'LINK'
                        ? 'URL Link'
                        : 'Text Solution'}
                      )
                    </h3>
                  </div>
                  <p className="text-caption text-ink-muted/90 leading-relaxed">
                    {validatedPayload.submissionInstructions ||
                      'Participants must submit their project deliverables according to event guidelines.'}
                  </p>
                  <div className="text-caption text-signal-live font-semibold">
                    Timing:{' '}
                    {validatedPayload.submissionTiming === 'DURING_REGISTRATION'
                      ? 'Collected During Registration Form'
                      : 'Submitted on "My Registrations" portal after registering'}
                  </div>
                </Card>
              )}

              {/* Custom Registration Questions Preview */}
              {validatedPayload.customQuestions &&
                validatedPayload.customQuestions.length > 0 && (
                  <PreviewQuestions questions={validatedPayload.customQuestions} />
                )}
            </div>

            {/* Right 1 Col: Metadata Sidebar */}
            <PreviewSidebar form={form} />
          </div>
        </div>

        </div>
      </div>

      {/* the save bar: fixed to the bottom of the screen, a quiet Edit and a wide Save in thumb reach */}
      <footer className="shrink-0 border-t border-hairline bg-surface-raised px-3 pb-[max(env(safe-area-inset-bottom),0.75rem)] pt-3 sm:px-6">
        <div className="mx-auto flex max-w-4xl items-center gap-2">
          <Button type="button" variant="outline" size="lg" onClick={close} disabled={isLoading}>
            Edit
          </Button>
          <Button
            type="button"
            variant="primary"
            size="lg"
            onClick={onConfirm}
            leftIcon={<CheckCircle2 className="w-4 h-4" />}
            isLoading={isLoading}
            disabled={isLoading || !status}
            className="flex-1 sm:ml-auto sm:flex-none"
          >
            {isEditing ? 'Save changes' : 'Save event'}
          </Button>
        </div>
        {!status && <p className="mx-auto mt-2 max-w-4xl text-caption text-signal-danger">Choose the event's status in the form before saving.</p>}
      </footer>
    </div>,
    document.body
  );
}

'use client';

import { sanitizeHtml } from '@/lib/core/safeHtml';
import { CheckCircle2, ExternalLink, Eye, FileText, Link as LinkIcon, UploadCloud, X } from 'lucide-react';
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

// Full-screen popup showing the event page as members will see it, with the
// final status choice and the confirm button.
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

  return (
    <div className="fixed inset-0 z-[99999] flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      {/* Full Screen Blur Backdrop */}
      <div
        className="fixed inset-0 bg-black/80 backdrop-blur-md transition-opacity animate-in fade-in duration-200"
        onClick={() => setShowPreviewModal(false)}
      />

      {/* Modal Dialog */}
      <div className="relative z-10 bg-surface-raised border border-hairline rounded-3xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden my-auto animate-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-hairline flex items-center justify-between bg-surface-raised backdrop-blur-sm shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-brand text-ink-invert shadow-sm">
              <Eye className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold font-display text-ink">
                Live Event Preview
              </h2>
              <p className="text-caption text-ink-muted">
                This is how the activity page will look to participants and house members.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <EventStatusBadge
              status={validatedPayload.status}
              registrationDeadline={validatedPayload.registrationDeadline}
            />
            <button
              type="button"
              onClick={() => setShowPreviewModal(false)}
              className="p-1.5 text-ink-faint hover:text-ink hover: hover:bg-surface-sunken rounded-xl transition-colors cursor-pointer"
              title="Close preview"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body (Scrollable) */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6 flex-1">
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
                  About the Activity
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

        {/* Modal Sticky Footer */}
        <div className="p-4 sm:p-5 border-t border-hairline flex flex-wrap items-center justify-between gap-3 bg-surface-raised backdrop-blur-sm shrink-0">
          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={() => setShowPreviewModal(false)}
            disabled={isLoading}
          >
            Back to Edit Form
          </Button>

          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={onConfirm}
            leftIcon={<CheckCircle2 className="w-4 h-4" />}
            isLoading={isLoading}
            disabled={isLoading || !status}
            className="ml-auto"
          >
            {isEditing ? 'Confirm & Update Event' : 'Confirm & Save Event'}
          </Button>
        </div>
      </div>
    </div>
  );
}

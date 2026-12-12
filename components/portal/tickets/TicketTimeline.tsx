'use client';

import { Registration, EventItem } from '@/types/portal';
import { Button } from '@/components/portal/ui/Button';
import { Card } from '@/components/portal/ui/Card';
import { Badge } from '@/components/portal/ui/Badge';
import { cn } from '@/lib/core/utils';
import { formatDate } from '@/lib/portal/utils/formatDate';
import { Calendar, MapPin, Clock, UploadCloud } from 'lucide-react';

interface TicketTimelineProps {
  /** Oldest event first. */
  chronologicalRegs: Registration[];
  eventsMap: Record<string, EventItem>;
  openSubmissionModal: (reg: Registration) => void;
  handleCancelRegistration: (registrationId: string) => void;
}

/** The "Timeline" view: every registration on one vertical spine, in date order. */
export function TicketTimeline({
  chronologicalRegs,
  eventsMap,
  openSubmissionModal,
  handleCancelRegistration,
}: TicketTimelineProps) {
  return (
    <div className="relative space-y-6">
      {/* Continuous vertical spine line centered exactly on the timeline track */}
      <div
        className="absolute left-4 sm:left-5 top-6 bottom-6 w-0.5 -translate-x-1/2 bg-hairline dark:bg-white/10 pointer-events-none"
        aria-hidden
      />

      {chronologicalRegs.map((reg: Registration) => {
        const ev = eventsMap[reg.eventId];
        const isPast = ev ? new Date(ev.endDateTime || ev.startDateTime).getTime() < Date.now() : false;
        const hasSubmission = ev?.requireSubmission;
        const isSubmitted = !!reg.submittedAt || (reg.submissionAnswers && Object.keys(reg.submissionAnswers).length > 0);

        return (
          <div key={reg.id} className="relative pl-8 sm:pl-11 group">
            {/* Timeline node marker — mathematically centered on the exact spine axis */}
            <span
              className={cn(
                'absolute left-4 sm:left-5 top-6 -translate-x-1/2 w-3.5 h-3.5 rounded-full border-2 border-surface dark:border-[rgb(var(--surface))] transition-all z-10',
                isPast
                  ? 'bg-ink-faint'
                  : isSubmitted
                  ? 'bg-signal-live ring-4 ring-signal-live/20'
                  : 'bg-brand ring-4 ring-brand/20 dark:bg-accent dark:ring-accent/20'
              )}
              aria-hidden
            />

            <Card elevation={1} className="p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-micro font-semibold text-accent dark:text-[rgb(var(--accent-vivid))]">
                      {ev?.mainEventId ? 'Festival Event' : 'Standalone'}
                    </span>
                    <Badge tone={isPast ? 'neutral' : 'live'} size="sm">
                      {isPast ? 'Past Event' : 'Upcoming'}
                    </Badge>
                    {reg.teamName && (
                      <Badge tone="accent" size="sm">
                        Team {reg.teamName}
                      </Badge>
                    )}
                  </div>
                  <h3 className="font-display font-bold text-title-sm text-ink">
                    {reg.eventTitle}
                  </h3>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {hasSubmission && (
                    <Button
                      size="sm"
                      variant={isSubmitted ? 'outline' : 'primary'}
                      onClick={() => openSubmissionModal(reg)}
                      leftIcon={<UploadCloud className="w-3.5 h-3.5" />}
                    >
                      {isSubmitted ? 'Deliverable' : 'Submit work'}
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleCancelRegistration(reg.id)}
                    className="text-signal-danger hover:bg-signal-danger/10 hover:text-signal-danger"
                  >
                    Cancel
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-hairline text-caption text-ink-muted">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-ink-faint shrink-0" />
                  <span>{ev ? formatDate(ev.startDateTime) : 'Date TBA'}</span>
                </div>
                {ev?.venue && (
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-ink-faint shrink-0" />
                    <span className="truncate">{ev.venue}</span>
                  </div>
                )}
                {hasSubmission && (
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-ink-faint shrink-0" />
                    <span className={isSubmitted ? 'text-signal-live font-semibold' : 'text-signal-warn font-semibold'}>
                      {isSubmitted ? 'Delivered' : 'Submission pending'}
                    </span>
                  </div>
                )}
              </div>
            </Card>
          </div>
        );
      })}
    </div>
  );
}

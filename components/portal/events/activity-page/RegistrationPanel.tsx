'use client';

import React from 'react';
import type { EventItem, Registration } from '@/types/portal';
import type { useToast } from '@/components/portal/ui/Toast';
import { UploadCloud, Check } from 'lucide-react';
import { formatDate } from '@/lib/portal/utils/formatDate';
import { cn } from '@/lib/core/utils';
import { ShareAndCalendar } from './ShareAndCalendar';
import { RulebookCard } from '@/components/portal/events/RulebookCard';

import type { ActivityStatus } from './utils';

interface RegistrationPanelProps {
  event: EventItem;
  isRegistered: boolean;
  myRegistration: Registration | null;
  status: ActivityStatus;
  toast: ReturnType<typeof useToast>;
  showCalendarMenu: boolean;
  setShowCalendarMenu: React.Dispatch<React.SetStateAction<boolean>>;
  onOpenRegistration: () => void;
  onOpenSubmission: () => void;
  onCancel: () => void;
  /** Laid out wide (the laptop spotlight): the rulebook slip at full size. */
  wide?: boolean;
}

/**
 * The ticket's stub: where registration stands, seats left, the rulebook
 * (right before the button that commits to it), and the one thing to do
 * next, as the main website's red signboard button. Lesser actions (edit,
 * cancel, share, calendar) stay quiet beneath it.
 */
export function RegistrationPanel({
  event,
  isRegistered,
  myRegistration,
  status,
  toast,
  showCalendarMenu,
  setShowCalendarMenu,
  onOpenRegistration,
  onOpenSubmission,
  onCancel,
  wide = false,
}: RegistrationPanelProps) {
  const { canRegister, closesSoon, closesIn, closedReason, seatsPct, seatsLeft, isFull, submissionTimings, startsIn, needsEntry, entryDue, googleForm } =
    status;

  return (
    <div className="space-y-4" aria-label="Registration">
      <div className="flex flex-col gap-3">
        {/* where it stands */}
        {isRegistered ? (
          <div className="space-y-1">
            <p className="kz-serif flex items-center gap-2 text-[1.35rem] leading-tight text-signal-live">
              <Check className="h-5 w-5" aria-hidden /> You&apos;re in
            </p>
            <p className="text-[0.875rem] text-ink-muted">
              {myRegistration?.teamName ? (
                <>
                  Team <span className="font-semibold text-ink">{myRegistration.teamName}</span> ·{' '}
                </>
              ) : null}
              {needsEntry
                ? `Send your entry${entryDue ? ` by ${formatDate(entryDue, false)}` : ''}`
                : `Take part ${startsIn || formatDate(event.startDateTime, false)}`}
            </p>
          </div>
        ) : canRegister ? (
          <div className="space-y-1">
            <p className="kz-serif text-[1.35rem] leading-tight text-ink">Registration is open</p>
            {/* The ticket's Closes field has the date; here only when it is close. */}
            {closesSoon && <p className="text-[0.875rem] font-semibold text-signal-danger">Closes {closesIn || formatDate(event.registrationDeadline)}</p>}
          </div>
        ) : (
          <div className="space-y-1">
            <p className="kz-serif text-[1.35rem] leading-tight text-ink">{closedReason}</p>
            <p className="text-[0.875rem] text-ink-muted">New events open on the Events page every week.</p>
          </div>
        )}

        {seatsPct !== null && !isRegistered && (
          <div className="w-full max-w-[15rem]">
            <div className="flex items-baseline justify-between text-[0.8rem]">
              <span className="text-ink-muted">Seats</span>
              <span className="font-semibold text-ink nums">{isFull ? 'Full' : `${seatsLeft} of ${event.maximumParticipants} left`}</span>
            </div>
            <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-surface-tint" aria-hidden>
              <span
                className={cn('block h-full origin-left rounded-full', isFull ? 'bg-signal-danger' : 'bg-ink/70')}
                style={{ transform: `scaleX(${(seatsPct ?? 0) / 100})` }}
              />
            </span>
          </div>
        )}
      </div>

      {/* The rulebook, right before the button that commits to it. */}
      {(canRegister || isRegistered) && event.rulebookUrl && <RulebookCard href={event.rulebookUrl} compact={!wide} />}

      {/* The one thing to do next. */}
      {(canRegister || needsEntry) && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {canRegister && googleForm ? (
            <a href={googleForm} target="_blank" rel="noopener noreferrer" className="kz-btn kz-btn--red kz-focus">
              Register now
            </a>
          ) : canRegister ? (
            <button type="button" onClick={() => onOpenRegistration()} className="kz-btn kz-btn--red kz-focus">
              Register now
            </button>
          ) : (
            <button type="button" onClick={() => onOpenSubmission()} className="kz-btn kz-btn--red kz-focus">
              <UploadCloud className="h-4 w-4" aria-hidden /> Send your entry
            </button>
          )}
          {canRegister && googleForm && <p className="text-[0.8rem] text-ink-muted">Opens a Google Form in a new tab.</p>}
          {canRegister && !googleForm && event.requireSubmission && (
            <p className="text-[0.8rem] text-ink-muted">
              {submissionTimings.includes('DURING_REGISTRATION') ? 'You add your entry while registering.' : 'You send your entry after registering.'}
            </p>
          )}
        </div>
      )}

      {/* Lesser actions, quiet. */}
      <div className="flex flex-wrap items-center gap-x-1 gap-y-1 border-t border-dashed border-hairline pt-3">
        {isRegistered && (
          <>
            {event.requireSubmission && !needsEntry && (
              <button type="button" onClick={() => onOpenSubmission()} className="kz-focus kz-sign h-10 rounded-md px-3 text-[0.72rem] uppercase tracking-[0.08em] text-ink hover:bg-surface-sunken">
                Update entry
              </button>
            )}
            <button type="button" onClick={() => onOpenRegistration()} className="kz-focus kz-sign h-10 rounded-md px-3 text-[0.72rem] uppercase tracking-[0.08em] text-ink hover:bg-surface-sunken">
              Edit details
            </button>
            <button type="button" onClick={() => onCancel()} className="kz-focus kz-sign h-10 rounded-md px-3 text-[0.72rem] uppercase tracking-[0.08em] text-signal-danger hover:bg-signal-danger/10">
              Cancel registration
            </button>
            <span aria-hidden className="mx-1 h-5 border-l border-hairline" />
          </>
        )}
        <ShareAndCalendar event={event} toast={toast} showCalendarMenu={showCalendarMenu} setShowCalendarMenu={setShowCalendarMenu} />
      </div>
    </div>
  );
}

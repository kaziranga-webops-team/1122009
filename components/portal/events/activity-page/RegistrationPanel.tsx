'use client';

import React from 'react';
import type { EventItem, Registration } from '@/types/portal';
import { Button } from '@/components/portal/ui/Button';
import type { useToast } from '@/components/portal/ui/Toast';
import { UploadCloud, Check } from 'lucide-react';
import { formatDate } from '@/lib/portal/utils/formatDate';
import { cn } from '@/lib/core/utils';
import { ShareAndCalendar } from './ShareAndCalendar';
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
}

/**
 * The ticket counter: where registration stands, seats left, and the one
 * thing to do next (register, send the entry, or manage a registration).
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
}: RegistrationPanelProps) {
  const {
    canRegister,
    closesSoon,
    closesIn,
    closedReason,
    seatsPct,
    seatsLeft,
    isFull,
    submissionTimings,
    startsIn,
    needsEntry,
    entryDue,
  } = status;

  return (
    <aside className="lg:sticky lg:top-20" aria-label="Registration">
      <div className="space-y-5 rounded-2xl border border-hairline bg-surface-raised p-5">
        {isRegistered ? (
          <div className="space-y-3">
            <p className="flex items-center gap-2 text-title-sm text-signal-live">
              <Check className="h-5 w-5" aria-hidden /> You&apos;re registered
            </p>
            {myRegistration?.teamName && (
              <p className="text-caption text-ink-muted">
                Team <span className="font-semibold text-ink">{myRegistration.teamName}</span>
              </p>
            )}
            {/* What's left to do, in order. */}
            <ol className="space-y-2 text-caption">
              <li className="flex items-center gap-2.5 text-ink">
                <span className="grid h-5 w-5 place-items-center rounded-full bg-signal-live text-white">
                  <Check className="h-3 w-3" aria-hidden />
                </span>
                Registered
              </li>
              {event.requireSubmission && (
                <li className={cn('flex items-center gap-2.5 text-ink', needsEntry && 'font-semibold')}>
                  <span className={cn('grid h-5 w-5 place-items-center rounded-full', needsEntry ? 'border-2 border-accent' : 'bg-signal-live text-white')}>
                    {!needsEntry && <Check className="h-3 w-3" aria-hidden />}
                  </span>
                  Send your entry{entryDue ? ` by ${formatDate(entryDue, false)}` : ''}
                </li>
              )}
              <li className="flex items-center gap-2.5 text-ink-muted">
                <span className="h-5 w-5 rounded-full border-2 border-hairline-strong" />
                Take part {startsIn || formatDate(event.startDateTime, false)}
              </li>
            </ol>
          </div>
        ) : canRegister ? (
          <div className="space-y-1">
            <p className="text-title-sm text-ink">Registration is open</p>
            <p className={cn('text-caption', closesSoon ? 'font-semibold text-accent' : 'text-ink-muted')}>
              Closes {closesIn || formatDate(event.registrationDeadline)}
            </p>
          </div>
        ) : (
          <div className="space-y-1">
            <p className="text-title-sm text-ink">{closedReason}</p>
            <p className="text-caption text-ink-muted">New activities open on the Events page every week.</p>
          </div>
        )}

        {seatsPct !== null && !isRegistered && (
          <div>
            <div className="flex items-baseline justify-between text-caption">
              <span className="text-ink-muted">Seats</span>
              <span className="font-semibold text-ink nums">{isFull ? 'Full' : `${seatsLeft} of ${event.maximumParticipants} left`}</span>
            </div>
            <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-surface-sunken" aria-hidden>
              <span
                className={cn('block h-full origin-left rounded-full', isFull ? 'bg-signal-danger' : 'bg-brand')}
                style={{ transform: `scaleX(${(seatsPct ?? 0) / 100})` }}
              />
            </span>
          </div>
        )}

        {/* The one thing to do next. */}
        {canRegister && (
          <Button size="lg" variant="accent" fullWidth onClick={() => onOpenRegistration()}>
            Register
          </Button>
        )}
        {needsEntry && (
          <Button size="lg" variant="accent" fullWidth leftIcon={<UploadCloud className="h-4 w-4" />} onClick={() => onOpenSubmission()}>
            Send your entry
          </Button>
        )}
        {isRegistered && (
          <div className="flex gap-2">
            {event.requireSubmission && !needsEntry && (
              <Button variant="secondary" size="sm" fullWidth onClick={() => onOpenSubmission()}>
                Update entry
              </Button>
            )}
            <Button variant="secondary" size="sm" fullWidth onClick={() => onOpenRegistration()}>
              Edit details
            </Button>
            <Button
              variant="ghost"
              size="sm"
              fullWidth
              onClick={() => onCancel()}
              className="text-signal-danger hover:bg-signal-danger/10 hover:text-signal-danger"
            >
              Cancel
            </Button>
          </div>
        )}
        {canRegister && event.requireSubmission && (
          <p className="text-caption text-ink-muted">
            {submissionTimings.includes('DURING_REGISTRATION') ? 'You add your entry while registering.' : 'You send your entry after registering.'}
          </p>
        )}

        <ShareAndCalendar
          event={event}
          toast={toast}
          showCalendarMenu={showCalendarMenu}
          setShowCalendarMenu={setShowCalendarMenu}
        />
      </div>
    </aside>
  );
}

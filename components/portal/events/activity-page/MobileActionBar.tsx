'use client';

import { formatDate } from '@/lib/portal/utils/formatDate';
import { cn } from '@/lib/core/utils';

interface MobileActionBarProps {
  needsEntry: boolean;
  closesSoon: boolean;
  closesIn: string;
  entryDue: string | null | undefined;
  registrationDeadline: string;
  /** The Google Form people register on, when the event has one. */
  googleForm: string | null;
  onRegister: () => void;
  onSubmitEntry: () => void;
}

/** Phones: the next action (register or send the entry) in reach of the thumb, above the tab bar. */
export function MobileActionBar({
  needsEntry,
  closesSoon,
  closesIn,
  entryDue,
  registrationDeadline,
  googleForm,
  onRegister,
  onSubmitEntry,
}: MobileActionBarProps) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] z-30 px-3 md:bottom-4 lg:hidden">
      <div className="kz-island pointer-events-auto mx-auto flex max-w-[26rem] items-center gap-3 rounded-[16px] py-2 pl-4 pr-2">
        <p className={cn('min-w-0 flex-1 truncate text-caption', closesSoon && !needsEntry ? 'font-semibold text-signal-danger' : 'text-ink-muted')}>
          {needsEntry ? `Entry due ${entryDue ? formatDate(entryDue, false) : 'soon'}` : `Closes ${closesIn || formatDate(registrationDeadline, false)}`}
        </p>
        {googleForm && !needsEntry ? (
          <a href={googleForm} target="_blank" rel="noopener noreferrer" className="kz-btn kz-btn--sm kz-btn--red kz-focus">
            Register now
          </a>
        ) : (
          <button type="button" onClick={() => (needsEntry ? onSubmitEntry() : onRegister())} className="kz-btn kz-btn--sm kz-btn--red kz-focus">
            {needsEntry ? 'Send entry' : 'Register now'}
          </button>
        )}
      </div>
    </div>
  );
}

'use client';

import React from 'react';
import { Button } from '@/components/portal/ui/Button';
import { formatDate } from '@/lib/portal/utils/formatDate';
import { cn } from '@/lib/core/utils';

interface MobileActionBarProps {
  needsEntry: boolean;
  closesSoon: boolean;
  closesIn: string;
  entryDue: string | null | undefined;
  registrationDeadline: string;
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
  onRegister,
  onSubmitEntry,
}: MobileActionBarProps) {
  return (
    <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 border-t border-hairline bg-surface-raised px-4 py-3 md:bottom-0 lg:hidden">
      <div className="mx-auto flex max-w-md items-center gap-3">
        <p className={cn('min-w-0 flex-1 truncate text-caption', closesSoon && !needsEntry ? 'font-semibold text-accent' : 'text-ink-muted')}>
          {needsEntry ? `Entry due ${entryDue ? formatDate(entryDue, false) : 'soon'}` : `Closes ${closesIn || formatDate(registrationDeadline, false)}`}
        </p>
        <Button variant="accent" onClick={() => (needsEntry ? onSubmitEntry() : onRegister())}>
          {needsEntry ? 'Send entry' : 'Register'}
        </Button>
      </div>
    </div>
  );
}

'use client';

import type { ReactNode } from 'react';
import { BellOff } from 'lucide-react';
import { cn } from '@/lib/core/utils';
import { BODY, SIGN, SOFT_SHADOW } from '@/components/portal/fx/shared';
import { WeaveBand } from '@/components/portal/fx/ornament/WeaveBand';

/** A single ornamental chit for the empty state. */
export function CaughtUpChit({
  title = 'All caught up',
  description = 'No new letters from the house. We will ring the bell when there is news.',
  footer,
  className,
}: {
  title?: string;
  description?: string;
  footer?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn('relative flex overflow-hidden rounded-[6px] border border-hairline bg-surface-raised text-ink', className)}
      style={{ boxShadow: SOFT_SHADOW }}
    >
      <WeaveBand kind="gamosa" vertical thickness={9} />
      <div className="relative flex flex-1 items-center gap-4 p-4">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand/10 text-brand">
          <BellOff className="h-5 w-5" aria-hidden />
        </span>
        <div className="relative min-w-0">
          <p className={cn(SIGN, 'text-[0.62rem] text-[var(--kz-green,#0f5e48)] dark:text-[var(--kz-marigold,#f6b51e)]')}>
            All caught up
          </p>
          <p className={cn(BODY, 'mt-1 text-[1rem] font-semibold leading-tight text-ink')}>{title}</p>
          <p className={cn(BODY, 'mt-0.5 text-[0.8rem] leading-snug text-ink-muted')}>{description}</p>
          {footer && <div className="mt-2">{footer}</div>}
        </div>
      </div>
    </div>
  );
}

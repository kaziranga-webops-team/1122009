import React from 'react';
import { CheckCircle2, Lock, FileEdit } from 'lucide-react';
import { Badge } from '@/components/portal/ui/Badge';
import { EventStatus } from '@/types/portal';

interface EventStatusBadgeProps {
  status: EventStatus;
  registrationDeadline?: string;
  /** Use on top of imagery, where the soft tones lack contrast. */
  onImage?: boolean;
}

export const EventStatusBadge: React.FC<EventStatusBadgeProps> = ({
  status,
  registrationDeadline,
  onImage = false,
}) => {
  const isDeadlinePassed =
    registrationDeadline && new Date() > new Date(registrationDeadline);

  if (onImage) {
    if (status === 'DRAFT') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-stage/70 backdrop-blur-md border border-white/15 text-[0.625rem] font-display font-bold uppercase tracking-wider text-white/90">
          <FileEdit className="w-3 h-3 text-signal-warn" aria-hidden />
          Draft
        </span>
      );
    }

    if (status === 'CLOSED' || isDeadlinePassed) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-stage/70 backdrop-blur-md border border-white/15 text-[0.625rem] font-display font-bold uppercase tracking-wider text-white/80">
          <Lock className="w-3 h-3 text-signal-danger" aria-hidden />
          Closed
        </span>
      );
    }

    if (status === 'COMPLETED') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-stage/70 backdrop-blur-md border border-white/15 text-[0.625rem] font-display font-bold uppercase tracking-wider text-white/70">
          <CheckCircle2 className="w-3 h-3 text-white/60" aria-hidden />
          Completed
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-stage/70 backdrop-blur-md border border-white/15 text-[0.625rem] font-display font-bold uppercase tracking-wider text-white/95">
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-signal-live" aria-hidden />
        Open
      </span>
    );
  }

  // One clear, still pill per state, in words a member reads at a glance.
  // The signal colours re-value in dark mode, so each reads in both themes.
  const pill = 'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.78rem] font-semibold leading-none ring-1';

  if (status === 'DRAFT') {
    return (
      <span className={`${pill} bg-signal-warn/10 text-signal-warn ring-signal-warn/30`}>
        <FileEdit className="h-3.5 w-3.5" aria-hidden />
        Draft
      </span>
    );
  }

  if (status === 'CLOSED' || isDeadlinePassed) {
    return (
      <span className={`${pill} bg-signal-danger/10 text-signal-danger ring-signal-danger/30`}>
        <Lock className="h-3.5 w-3.5" aria-hidden />
        Registration closed
      </span>
    );
  }

  if (status === 'COMPLETED') {
    return (
      <span className={`${pill} bg-surface-sunken text-ink-muted ring-hairline`}>
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
        Completed
      </span>
    );
  }

  return (
    <span className={`${pill} bg-signal-live/12 text-signal-live ring-signal-live/35`}>
      <span className="grid h-3.5 w-3.5 place-items-center rounded-full bg-signal-live/20" aria-hidden>
        <span className="h-1.5 w-1.5 rounded-full bg-signal-live" />
      </span>
      Registration open
    </span>
  );
};

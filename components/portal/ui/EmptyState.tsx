import React from 'react';
import { cn } from '@/lib/core/utils';
import { RangoliMedallion } from '@/components/portal/patterns/FloorArt';
import { KolamTile } from '@/components/portal/patterns/Tiles';
import { SpotMotif, type SpotMotifName } from '@/components/portal/patterns/SpotMotifs';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  size?: 'sm' | 'md';
  /**
   * The spot illustration shown when no `icon` is given (default the
   * japi). Pass a different one per page to keep empty screens personal.
   */
  motif?: SpotMotifName;
}

/**
 * Nothing here yet: a faint kolam ground, a line rangoli drawn behind a
 * spot illustration (or the caller's icon), and a friendly line.
 */
export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  className,
  size = 'md',
  motif = 'japi',
}) => {
  const sm = size === 'sm';
  return (
    <div
      className={cn(
        'relative isolate overflow-hidden rounded-[0.8rem] border border-dashed border-hairline-strong bg-surface-raised/60',
        'flex flex-col items-center justify-center text-center',
        sm ? 'px-6 py-9 gap-3' : 'px-6 py-14 gap-4',
        className
      )}
    >
      <KolamTile fade="radial" className="-z-10" />
      <div className="relative flex flex-col items-center gap-4 max-w-sm">
        <span className={cn('relative grid place-items-center', sm ? 'h-20 w-20' : 'h-28 w-28')} aria-hidden>
          <RangoliMedallion size="100%" className="absolute inset-0 opacity-30" />
          {icon ? (
            <span className="relative grid place-items-center h-12 w-12 rounded-[10px] bg-surface-raised text-ink-muted ring-1 ring-hairline-strong [&>svg]:w-6 [&>svg]:h-6">
              {icon}
            </span>
          ) : (
            <SpotMotif name={motif} size={sm ? 40 : 56} className="relative" />
          )}
        </span>
        <div className="space-y-1.5">
          <h3 className="font-display text-title-sm text-ink">{title}</h3>
          {description && <p className="text-caption text-ink-muted leading-relaxed">{description}</p>}
        </div>
        {action && <div className="pt-1">{action}</div>}
      </div>
    </div>
  );
};

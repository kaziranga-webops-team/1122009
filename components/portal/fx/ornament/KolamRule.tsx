'use client';

import { cn } from '@/lib/core/utils';

/** A kolam-style divider: a dotted rule with a looped knot in the middle. */
export function KolamRule({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={cn('flex items-center gap-2 text-current', className)}>
      <span
        className="h-px flex-1"
        style={{ backgroundImage: 'radial-gradient(currentColor 1px, transparent 1.4px)', backgroundSize: '6px 2px', height: 2 }}
      />
      <svg viewBox="0 0 40 16" width="40" height="16" fill="none" stroke="currentColor" strokeWidth="1.3">
        <path d="M4 8c4-6 8-6 12 0s8 6 12 0 8-6 8 0-4 6-8 0-8-6-12 0-8 6-12 0z" />
        <circle cx="20" cy="8" r="1.4" fill="currentColor" />
      </svg>
      <span
        className="h-px flex-1"
        style={{ backgroundImage: 'radial-gradient(currentColor 1px, transparent 1.4px)', backgroundSize: '6px 2px', height: 2 }}
      />
    </span>
  );
}

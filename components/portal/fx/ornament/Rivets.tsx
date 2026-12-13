'use client';

import { cn } from '@/lib/core/utils';

/* ─── Brass rivets, for signboards ───────────────────────────────────── */

export function Rivets({ inset = 6, className }: { inset?: number; className?: string }) {
  const dot = 'absolute h-[5px] w-[5px] rounded-full bg-[var(--kz-brass-light,#e3a936)] shadow-[inset_-1px_-1px_0_rgba(0,0,0,0.35)]';
  return (
    <span aria-hidden="true" className={cn('pointer-events-none absolute inset-0', className)}>
      <span className={dot} style={{ left: inset, top: inset }} />
      <span className={dot} style={{ right: inset, top: inset }} />
      <span className={dot} style={{ left: inset, bottom: inset }} />
      <span className={dot} style={{ right: inset, bottom: inset }} />
    </span>
  );
}

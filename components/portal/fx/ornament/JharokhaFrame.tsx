'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/core/utils';

/* ─── Jharokha ───────────────────────────────────────────────────────── */

/**
 * A cusped jharokha window: brass outline, a little finial and dome, and the
 * child (initials or an avatar) set inside the arch.
 */
export function JharokhaFrame({
  children,
  size = 96,
  className,
  innerClassName,
}: {
  children: ReactNode;
  /** Width in px; height is 1.2x. */
  size?: number;
  className?: string;
  innerClassName?: string;
}) {
  const arch = 'M14 118V58C14 38 30 24 50 15C70 24 86 38 86 58V118Z';
  const cusp =
    'M22 112V60c0-3 3-5 5-4c0-6 4-10 8-9c1-6 6-10 10-10c1-4 3-6 5-7c2 1 4 3 5 7c4 0 9 4 10 10c4-1 8 3 8 9c2-1 5 1 5 4v52z';
  return (
    <span className={cn('relative inline-block shrink-0', className)} style={{ width: size, height: size * 1.2 }}>
      <svg aria-hidden="true" viewBox="0 0 100 120" className="absolute inset-0 h-full w-full overflow-visible">
        {/* dome + finial */}
        <path d="M38 14c0-6 6-10 12-10s12 4 12 10z" fill="var(--kz-brass, #9c5d14)" />
        <path d="M50 0v5" stroke="var(--kz-brass, #9c5d14)" strokeWidth="2" strokeLinecap="round" />
        <circle cx="50" cy="1.6" r="1.8" fill="var(--kz-marigold, #f6b51e)" />
        <path d={arch} fill="var(--kz-brass-light, #e3a936)" stroke="var(--kz-brass, #9c5d14)" strokeWidth="2" />
        <path d={cusp} fill="#fbf3df" stroke="var(--kz-brass, #9c5d14)" strokeWidth="1.4" />
        {/* chhajja ledge and brackets */}
        <rect x="6" y="112" width="88" height="7" rx="1.5" fill="var(--kz-brass, #9c5d14)" />
        <path d="M14 112l-5 -7h10zM86 112l5 -7h-10z" fill="var(--kz-brass, #9c5d14)" />
        <g fill="var(--kz-red, #c8102e)">
          <circle cx="18" cy="66" r="1.6" />
          <circle cx="82" cy="66" r="1.6" />
          <circle cx="18" cy="84" r="1.6" />
          <circle cx="82" cy="84" r="1.6" />
          <circle cx="18" cy="102" r="1.6" />
          <circle cx="82" cy="102" r="1.6" />
        </g>
      </svg>
      <span
        className={cn('absolute grid place-items-center overflow-hidden', innerClassName)}
        style={{
          left: '22%',
          right: '22%',
          top: '27%',
          bottom: '7%',
          borderRadius: '50% 50% 0 0 / 34% 34% 0 0',
          color: 'var(--kz-ink, #1c130c)',
        }}
      >
        {children}
      </span>
    </span>
  );
}

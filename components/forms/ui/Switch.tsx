'use client';

import React from 'react';
import { cn } from '@/lib/core/utils';

/**
 * An on/off switch, measured: a 44 × 24 track, a 20px knob held 2px from
 * every edge, so it travels exactly 20px (2 + 20 + 20 + 2 = 44). The knob is
 * anchored with left/top, never left to the button's centring, which is what
 * pushed it outside the track before. The whole row is the tap target
 * (44px+), and the switch says its state to screen readers.
 */
export const Switch: React.FC<{
  checked: boolean;
  onChange: (v: boolean) => void;
  label: React.ReactNode;
  description?: React.ReactNode;
  disabled?: boolean;
  className?: string;
}> = ({ checked, onChange, label, description, disabled, className }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    disabled={disabled}
    onClick={() => onChange(!checked)}
    className={cn(
      'group flex min-h-11 w-full items-center justify-between gap-4 rounded-[8px] text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface-raised disabled:cursor-not-allowed disabled:opacity-50',
      className
    )}
  >
    <span className="min-w-0">
      <span className="block text-[0.9375rem] font-semibold text-ink">{label}</span>
      {description && <span className="block text-[0.8125rem] leading-snug text-ink-muted">{description}</span>}
    </span>
    <span aria-hidden className={cn('relative h-6 w-11 shrink-0 rounded-full transition-colors duration-150', checked ? 'bg-brand' : 'bg-hairline-strong group-hover:bg-ink-faint/60')}>
      <span
        className={cn(
          'absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow-[0_1px_2px_rgb(28_19_12/0.25)] transition-transform duration-150 motion-reduce:transition-none',
          checked ? 'translate-x-5' : 'translate-x-0'
        )}
      />
    </span>
  </button>
);

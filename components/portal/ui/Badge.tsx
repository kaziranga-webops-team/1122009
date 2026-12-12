import React from 'react';
import { cn } from '@/lib/core/utils';

type Tone =
  | 'neutral'
  | 'brand'
  | 'accent'
  | 'live'
  | 'warn'
  | 'danger'
  | 'info'
  | 'inverse';

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: Tone;
  size?: 'sm' | 'md';
  /** Solid fills read louder — use for a single primary status per surface. */
  solid?: boolean;
  /** Adds a pulsing dot. For genuinely live states only. */
  pulse?: boolean;
}

/*
 * Soft badges are rubber stamps: an inked double rule in the tone colour
 * on a faint wash of it, Akasha capitals. Solid badges are a signwriter's
 * painted label with clipped corners. Neither is rotated, so they sit
 * straight in dense tables.
 */
const soft: Record<Tone, string> = {
  neutral: 'bg-ink/[0.04] text-ink-muted',
  brand: 'bg-brand/[0.08] text-brand',
  accent: 'bg-accent-soft/70 text-accent',
  live: 'bg-signal-live/[0.08] text-signal-live',
  warn: 'bg-signal-warn/[0.1] text-signal-warn',
  danger: 'bg-signal-danger/[0.08] text-signal-danger',
  info: 'bg-signal-info/[0.08] text-signal-info',
  inverse: 'bg-ink/85 text-ink-invert',
};

const filled: Record<Tone, string> = {
  neutral: 'bg-ink-muted text-ink-invert',
  brand: 'bg-brand text-brand-contrast',
  accent: 'bg-[rgb(var(--accent-vivid))] text-accent-contrast',
  live: 'bg-signal-live text-signal-contrast',
  warn: 'bg-signal-warn text-signal-contrast',
  danger: 'bg-signal-danger text-signal-contrast',
  info: 'bg-signal-info text-signal-contrast',
  inverse: 'bg-ink text-ink-invert',
};

const dotTone: Record<Tone, string> = {
  neutral: 'bg-ink-faint',
  brand: 'bg-brand',
  accent: 'bg-[rgb(var(--accent-vivid))]',
  live: 'bg-signal-live',
  warn: 'bg-signal-warn',
  danger: 'bg-signal-danger',
  info: 'bg-signal-info',
  inverse: 'bg-ink-invert',
};

export const Badge: React.FC<BadgeProps> = ({
  children,
  tone = 'neutral',
  size = 'md',
  solid = false,
  pulse = false,
  className,
  ...props
}) => (
  <span
    className={cn(
      'inline-flex items-center gap-1.5 font-sign uppercase tracking-[0.1em] whitespace-nowrap leading-none',
      size === 'sm' ? 'px-1.5 pt-[0.3em] pb-[0.22em] text-[0.62rem]' : 'px-2 pt-[0.34em] pb-[0.26em] text-[0.68rem]',
      solid
        ? cn('ed-signboard [--cut:4px]', filled[tone])
        : cn(
            'rounded-[3px] border-[1.5px] border-current',
            // the inner rule of the rubber stamp
            'shadow-[inset_0_0_0_1px_rgb(var(--surface-raised)),inset_0_0_0_1.75px_currentColor]',
            tone === 'inverse' && 'border-transparent shadow-none',
            soft[tone]
          ),
      className
    )}
    {...props}
  >
    {pulse && (
      <span className="relative flex w-1.5 h-1.5 shrink-0" aria-hidden>
        <span className={cn('absolute inset-0 rounded-full animate-live-ping', dotTone[tone])} />
        <span className={cn('relative w-1.5 h-1.5 rounded-full', dotTone[tone])} />
      </span>
    )}
    {children}
  </span>
);

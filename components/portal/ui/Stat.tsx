import React from 'react';
import { cn } from '@/lib/core/utils';
import { RangoliMedallion } from '@/components/portal/patterns/FloorArt';
import type { Tone as OrnTone } from '@/components/portal/patterns/palette';

interface StatProps {
  label: React.ReactNode;
  value: React.ReactNode;
  icon?: React.ReactNode;
  /** Secondary line under the value — a delta, a deadline, a total. */
  meta?: React.ReactNode;
  tone?: 'default' | 'brand' | 'accent' | 'live';
  className?: string;
}

const toneText: Record<NonNullable<StatProps['tone']>, string> = {
  default: 'text-ink-muted',
  brand: 'text-brand',
  accent: 'text-accent',
  live: 'text-signal-live',
};

const toneOrn: Record<NonNullable<StatProps['tone']>, OrnTone> = {
  default: 'ornament',
  brand: 'forest',
  accent: 'gamosa',
  live: 'forest',
};

/**
 * A figure in Akasha numerals, set on a faint line rangoli. Flat paper:
 * the number is the point, read at a glance.
 */
export const Stat: React.FC<StatProps> = ({ label, value, icon, meta, tone = 'default', className }) => (
  <div
    className={cn(
      'group relative isolate flex items-start gap-4 p-5 rounded-[0.7rem] overflow-hidden',
      'bg-surface-raised border border-hairline-strong/80',
      className
    )}
  >
    <RangoliMedallion
      size={132}
      tone={toneOrn[tone]}
      className="pointer-events-none absolute -right-8 -top-9 -z-10 opacity-[0.14] transition-transform duration-500 ease-editorial group-hover:rotate-[30deg]"
    />
    {icon && (
      <span
        className={cn(
          'relative grid place-items-center w-11 h-11 rounded-full shrink-0 border-[1.5px] border-current bg-surface-raised',
          '[&>svg]:w-5 [&>svg]:h-5',
          toneText[tone]
        )}
        aria-hidden
      >
        {icon}
      </span>
    )}
    <div className="relative min-w-0 space-y-1.5">
      <div className="font-sign text-[2rem] leading-none text-ink nums">{value}</div>
      <div className="ed-label text-ink-muted">{label}</div>
      {meta && <div className="text-micro text-ink-faint pt-0.5">{meta}</div>}
    </div>
  </div>
);

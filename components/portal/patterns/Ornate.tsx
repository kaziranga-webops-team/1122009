import type { ReactNode } from 'react';
import { cn } from '@/lib/core/utils';
import { toneColor, type Tone } from './palette';

/* ─── Divider centre pieces (24×24, currentColor) ─── */

function CentreLotus() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width={24} height={24} fill="none" stroke="currentColor" strokeWidth={1.3} strokeLinejoin="round">
      <path d="M12 4C14.5 8 14.5 12 12 16C9.5 12 9.5 8 12 4Z" />
      <path d="M12 16C8 15 6 12 6.5 8.5C9.5 10 11.5 13 12 16ZM12 16C16 15 18 12 17.5 8.5C14.5 10 12.5 13 12 16Z" />
      <path d="M7 19Q12 21 17 19" />
    </svg>
  );
}
function CentreDiamond() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width={22} height={22} fill="currentColor">
      <path d="M10 3h4v2h2v2h2v2h2v2h1v2h-1v2h-2v2h-2v2h-2v2h-4v-2H8v-2H6v-2H4v-2H3v-2h1V9h2V7h2V5h2Z" />
      <path d="M11 9h2v2h2v2h-2v2h-2v-2H9v-2h2Z" fill="rgb(var(--surface))" />
    </svg>
  );
}
function CentreRangoli() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width={24} height={24} fill="currentColor">
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <ellipse key={a} cx="12" cy="5.2" rx="1.9" ry="3.6" transform={`rotate(${a} 12 12)`} opacity={a % 90 ? 0.55 : 1} />
      ))}
      <circle cx="12" cy="12" r="2.6" />
    </svg>
  );
}
function CentreDots() {
  return (
    <svg aria-hidden="true" viewBox="0 0 30 8" width={30} height={8} fill="currentColor">
      <circle cx="4" cy="4" r="2" />
      <circle cx="15" cy="4" r="3" />
      <circle cx="26" cy="4" r="2" />
    </svg>
  );
}

const CENTRES = { lotus: CentreLotus, diamond: CentreDiamond, rangoli: CentreRangoli, dots: CentreDots };

function Taper({ flip = false }: { flip?: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 6" preserveAspectRatio="none" className={cn('h-1.5 min-w-4 flex-1', flip && '-scale-x-100')} fill="currentColor">
      <path d="M0 3L100 1.3V4.7Z" />
    </svg>
  );
}

/**
 * A section separator: two tapering painted lines meeting at a centre motif
 * (or a short Akasha label). Inks itself from --ornament.
 */
export function OrnateDivider({
  motif = 'lotus',
  label,
  tone = 'ornament',
  className,
}: {
  motif?: keyof typeof CENTRES | ReactNode;
  /** Short text in the middle instead of a motif ("Past events"). */
  label?: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  const Centre = typeof motif === 'string' && motif in CENTRES ? CENTRES[motif as keyof typeof CENTRES] : null;
  return (
    <div
      role={label ? 'separator' : undefined}
      aria-hidden={label ? undefined : true}
      className={cn('flex w-full items-center gap-2.5', className)}
      style={{ color: toneColor(tone) }}
    >
      <Taper />
      <span className="h-1.5 w-1.5 shrink-0 rotate-45 bg-current" />
      {label ? (
        <span className="ed-label shrink-0 px-1 pt-[0.15em] text-ink-muted">{label}</span>
      ) : Centre ? (
        <Centre />
      ) : (
        motif
      )}
      <span className="h-1.5 w-1.5 shrink-0 rotate-45 bg-current" />
      <Taper flip />
    </div>
  );
}

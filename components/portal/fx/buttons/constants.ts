/**
 * Shared look for the FX signboard buttons (cut corners, Akasha capitals).
 * See the individual button files in this folder.
 */

import { cn } from '@/lib/core/utils';
import { SIGN } from '../shared';

/* ─── Signboard base ─────────────────────────────────────────────────── */

export const BASE = cn(
  SIGN,
  'relative inline-flex min-h-11 select-none items-center justify-center gap-2 overflow-hidden px-5 text-[0.8rem] leading-none',
  'transition-[transform,opacity] duration-150 active:translate-y-[1px] disabled:cursor-not-allowed disabled:opacity-50',
  'focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[rgb(var(--brand))]'
);

/** The signature offset-print shadow for a primary CTA (on a wrapper, since clip-path would clip box-shadow). */
export const SIGNATURE_FILTER = 'drop-shadow(3px 3px 0 rgb(28 19 12 / 0.85))';

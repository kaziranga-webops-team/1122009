'use client';

/**
 * Shared bits for the portal FX kit: the house palette as CSS variables (with
 * fallbacks, so a component still reads right if the site stylesheet is missing), class
 * shortcuts for the three house typefaces, a cut-corner signboard clip-path,
 * a perforated postage-stamp chip and a reduced-motion helper.
 *
 * Everything colour-related goes through either the portal tokens
 * (bg-surface-raised, text-ink, border-hairline...) or the --kz-* variables,
 * so the foundation agent's re-theme of the portal tokens (app/styles/portal/tokens.css) carries through.
 */

import React, { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { CircleCheckBig } from '@/components/icons/animated/circle-check-big';
import { CircleX } from '@/components/icons/animated/circle-x';
import { TriangleAlert } from '@/components/icons/animated/triangle-alert';
import { Info } from '@/components/icons/animated/info';
import { cn } from '@/lib/core/utils';

/* ─── Palette ─────────────────────────────────────────────────────────── */

export const KZ = {
  cream: 'var(--kz-cream, #f5e9cf)',
  paper2: 'var(--kz-paper-2, #ebd9b2)',
  ink: 'var(--kz-ink, #1c130c)',
  muted: 'var(--kz-muted, #5e4a35)',
  green: 'var(--kz-green, #0f5e48)',
  deep: 'var(--kz-deep, #0a3b2f)',
  red: 'var(--kz-red, #c8102e)',
  brass: 'var(--kz-brass, #9c5d14)',
  brassLight: 'var(--kz-brass-light, #e3a936)',
  marigold: 'var(--kz-marigold, #f6b51e)',
  rani: 'var(--kz-rani, #e2387a)',
  cobalt: 'var(--kz-cobalt, #2343b8)',
  indigo: 'var(--kz-indigo, #1d2a5b)',
  gold: 'var(--kz-gold-soft, #f2c66b)',
} as const;

/** Confetti / paper-bit colours: marigold, gamosa red, rani pink, cobalt, forest. */
export const CONFETTI = ['#f6b51e', '#c8102e', '#e2387a', '#2343b8', '#0f5e48', '#f2c66b'];

/* ─── Type shortcuts ──────────────────────────────────────────────────── */

/** Akasha signwriter capitals: labels, numerals, buttons. */
export const SIGN = 'font-[family-name:var(--kz-f-sign)] uppercase tracking-[0.12em]';
/** Yatra One display titles. */
export const DISPLAY = 'font-[family-name:var(--kz-f-display)]';
/** Mukta reading text. */
export const BODY = 'font-[family-name:var(--kz-f-body)]';
/** Monospace "printed" receipt lines (Akasha falls back to Courier). */
export const MONO = 'font-[family-name:var(--kz-f-sign)] tracking-[0.06em]';

/* ─── Shapes ─────────────────────────────────────────────────────────── */

/** Cut-corner signboard clip-path, same geometry as .kz-btn. */
export function cutCorners(n = 10): string {
  return `polygon(${n}px 0, calc(100% - ${n}px) 0, 100% ${n}px, 100% calc(100% - ${n}px), calc(100% - ${n}px) 100%, ${n}px 100%, 0 calc(100% - ${n}px), 0 ${n}px)`;
}

/** Postage-stamp perforated edge as a CSS mask (solid centre + a ring of holes). */
export const STAMP_MASK =
  'linear-gradient(#000 0 0) center / calc(100% - 6px) calc(100% - 6px) no-repeat, radial-gradient(circle, #0000 1.6px, #000 1.9px) -3px -3px / 6px 6px';

/** Airmail-envelope stripe in a colour. */
export function airmailStripe(color: string): string {
  return `repeating-linear-gradient(-45deg, ${color} 0 6px, transparent 6px 9px, ${KZ.cobalt} 9px 15px, transparent 15px 18px)`;
}

/** Faint paper grain, layered under content (works on both themes). */
export const PAPER_GRAIN: CSSProperties = {
  backgroundImage:
    'radial-gradient(rgb(var(--ink) / 0.035) 1px, transparent 1.2px), radial-gradient(rgb(var(--ink) / 0.025) 1px, transparent 1.2px)',
  backgroundSize: '7px 7px, 11px 11px',
  backgroundPosition: '0 0, 3px 5px',
};

/* ─── Tones ──────────────────────────────────────────────────────────── */

export type FxTone = 'success' | 'error' | 'warning' | 'info';

export const TONE: Record<
  FxTone,
  { bg: string; fg: string; word: string; Icon: React.ElementType }
> = {
  success: { bg: KZ.green, fg: KZ.cream, word: 'Done', Icon: CircleCheckBig },
  error: { bg: KZ.red, fg: '#fff', word: 'Oops', Icon: CircleX },
  warning: { bg: KZ.marigold, fg: KZ.ink, word: 'Heads up', Icon: TriangleAlert },
  info: { bg: KZ.cobalt, fg: '#fff', word: 'Notice', Icon: Info },
};

/** A small perforated postage stamp carrying an icon, coloured by tone. */
export function ToneStamp({
  tone = 'info',
  icon,
  size = 36,
  animate,
  className,
  style,
}: {
  tone?: FxTone;
  icon?: ReactNode;
  /** Play the (animated) tone icon. Ignored when `icon` is passed. */
  animate?: boolean;
  /** Edge in px; multiples of 6 give clean perforations. */
  size?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const t = TONE[tone];
  const Icon = t.Icon;
  return (
    <span
      aria-hidden="true"
      className={cn('relative inline-grid shrink-0 place-items-center', className)}
      style={{
        width: size,
        height: size,
        background: t.bg,
        color: t.fg,
        mask: STAMP_MASK,
        WebkitMask: STAMP_MASK,
        ...style,
      }}
    >
      <span
        className="absolute inset-[5px] border border-current opacity-40"
        style={{ borderRadius: 1 }}
      />
      {icon ?? (
        <Icon
          className="relative"
          size={Math.round(size * 0.46)}
          strokeWidth={2.2}
          animate={animate}
        />
      )}
    </span>
  );
}

/** A tilted rubber-stamp word ("ADMIT ONE", "PAID", "DONE"). */
export function RubberStamp({
  children,
  color = KZ.red,
  rotate = -8,
  className,
  style,
}: {
  children: ReactNode;
  color?: string;
  rotate?: number;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span
      className={cn(
        SIGN,
        'inline-flex items-center justify-center border-[2.5px] px-2.5 py-1 text-[0.8rem] leading-none',
        className
      )}
      style={{
        color,
        borderColor: 'currentColor',
        transform: `rotate(${rotate}deg)`,
        boxShadow: 'inset 0 0 0 2px transparent, inset 0 0 0 3.5px currentColor',
        borderRadius: 4,
        ...style,
      }}
    >
      {children}
    </span>
  );
}

/* ─── Motion helpers ─────────────────────────────────────────────────── */

export const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';
export const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

export const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' &&
  !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Live prefers-reduced-motion flag (false during SSR). */
export function useReducedMotionFlag(): boolean {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const q = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!q) return;
    setReduce(q.matches);
    const on = () => setReduce(q.matches);
    q.addEventListener('change', on);
    return () => q.removeEventListener('change', on);
  }, []);
  return reduce;
}

/** Live media-query flag (false during SSR). */
export function useMediaQuery(query: string): boolean {
  const [match, setMatch] = useState(false);
  useEffect(() => {
    const q = window.matchMedia?.(query);
    if (!q) return;
    setMatch(q.matches);
    const on = () => setMatch(q.matches);
    q.addEventListener('change', on);
    return () => q.removeEventListener('change', on);
  }, [query]);
  return match;
}

export function haptic(ms = 8): void {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(ms);
    } catch {
      /* some browsers throw when not user-activated */
    }
  }
}

export const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);

/* ─── Elevation ──────────────────────────────────────────────────────── */

/**
 * Soft, warm, blurred shadow for things floating above the page (toasts, the
 * notification stack, popovers). Works on both themes: in dark mode the ink
 * tint simply reads as depth.
 */
export const SOFT_SHADOW =
  '0 1px 2px rgb(28 19 12 / 0.08), 0 10px 24px -8px rgb(28 19 12 / 0.28), 0 24px 48px -24px rgb(28 19 12 / 0.30)';

/**
 * The hard offset-print shadow. A SIGNATURE: reserve it for one or two things
 * per screen (the receipt ticket, the member pass, a primary CTA).
 */
export const PRINT_SHADOW = '4px 4px 0 rgb(28 19 12 / 0.88), 0 18px 30px -18px rgb(28 19 12 / 0.45)';

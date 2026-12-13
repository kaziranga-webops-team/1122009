'use client';

/**
 * Tear mechanics (after KokonutUI tear-button, MIT) and a generic <TearButton>.
 *
 * useTear(): drag a stub along an axis (or click / Enter / Space) and it tears
 * along the perforation in little stick-slip steps, hole by hole. Let go
 * early and it springs back; pass the line and it rips free. Used by
 * <TearButton> and by <RegistrationReceipt>.
 *
 * <TearButton>: a ticket-shaped confirm control. The body carries the label;
 * the stub on the right says TEAR. Tear the stub off (drag right, click, or
 * Enter) and it falls away in a scatter of marigold / gamosa-red paper bits;
 * the body then shows the confirmed state.
 */

import React, { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useTransform,
  type MotionValue,
} from 'framer-motion';
import { Scissors } from 'lucide-react';
import { Check } from '@/components/icons/animated/check';
import { cn } from '@/lib/core/utils';
import { BODY, SIGN, haptic, useReducedMotionFlag } from './shared';
import { BUTTON_TONE, type FxButtonTone } from '@/components/portal/fx/ornament/constants';
import { PaperBurst } from '@/components/portal/fx/ornament/PaperBurst';

/* ─── useTear ────────────────────────────────────────────────────────── */

const HOLES = 7;

/** Stick-slip: the paper resists, then gives one hole at a time. */
function stickSlip(raw: number) {
  const k = Math.min(Math.max(raw, 0), 1) * HOLES;
  const base = Math.floor(k);
  const frac = k - base;
  return (base + frac * frac * frac) / HOLES;
}

export interface UseTearOptions {
  /** Unit vector of the pull: {x:1,y:0} = drag right, {x:0,y:1} = drag down. */
  axis?: { x: number; y: number };
  /** Pull in px for a full tear. */
  distance?: number;
  disabled?: boolean;
  onTorn?: () => void;
}

export interface UseTear {
  /** 0 → 1 as the perforation gives. */
  progress: MotionValue<number>;
  /** Started tearing (show jagged edges). */
  tearing: boolean;
  torn: boolean;
  /** Tear it programmatically (click / key). */
  tear: () => void;
  reset: () => void;
  bind: {
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => void;
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => void;
    onPointerUp: (e: React.PointerEvent<HTMLElement>) => void;
    onPointerCancel: (e: React.PointerEvent<HTMLElement>) => void;
    onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => void;
  };
}

export function useTear({ axis = { x: 1, y: 0 }, distance = 90, disabled, onTorn }: UseTearOptions = {}): UseTear {
  const progress = useMotionValue(0);
  const reduce = useReducedMotionFlag();
  const [torn, setTorn] = useState(false);
  const [tearing, setTearing] = useState(false);
  const drag = useRef<{ id: number; x: number; y: number; moved: number } | null>(null);
  const lastHole = useRef(0);
  const tornRef = useRef(false);
  const onTornRef = useRef(onTorn);
  onTornRef.current = onTorn;

  useMotionValueEvent(progress, 'change', (v) => {
    if (v > 0.02 && !tearing) setTearing(true);
    if (v <= 0.005 && tearing && !tornRef.current) setTearing(false);
    const hole = Math.floor(v * HOLES);
    if (hole > lastHole.current) haptic(5);
    lastHole.current = hole;
  });

  const finish = useCallback(() => {
    if (tornRef.current) return;
    tornRef.current = true;
    setTorn(true);
    setTearing(true);
    haptic(16);
    onTornRef.current?.();
  }, []);

  const tear = useCallback(() => {
    if (tornRef.current || disabled) return;
    if (reduce) {
      progress.set(1);
      finish();
      return;
    }
    animate(progress, 1, { duration: 0.42, ease: [0.5, 0, 0.75, 0] }).then(finish);
  }, [disabled, reduce, progress, finish]);

  const reset = useCallback(() => {
    tornRef.current = false;
    setTorn(false);
    setTearing(false);
    progress.set(0);
  }, [progress]);

  const release = (e: React.PointerEvent<HTMLElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (d.moved < 5) {
      tear();
      return;
    }
    const v = progress.get();
    if (v >= 0.8) {
      animate(progress, 1, { duration: 0.12 }).then(finish);
    } else {
      animate(progress, 0, { type: 'spring', stiffness: 520, damping: 24 });
    }
  };

  const bind: UseTear['bind'] = {
    onPointerDown: (e) => {
      if (disabled || tornRef.current) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 };
    },
    onPointerMove: (e) => {
      const d = drag.current;
      if (!d || d.id !== e.pointerId) return;
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      d.moved = Math.max(d.moved, Math.hypot(dx, dy));
      const pull = Math.max(0, dx * axis.x + dy * axis.y) / distance;
      progress.set(reduce ? Math.min(pull, 1) : stickSlip(pull));
    },
    onPointerUp: release,
    onPointerCancel: (e) => {
      if (drag.current?.id !== e.pointerId) return;
      drag.current = null;
      animate(progress, 0, { duration: 0.2 });
    },
    onKeyDown: (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        tear();
      }
    },
  };

  return { progress, tearing, torn, tear, reset, bind };
}

/* ─── Jagged torn edges ──────────────────────────────────────────────── */

/** A clip-path polygon with a ragged (torn) edge on one side. */
export function raggedEdge(side: 'top' | 'bottom' | 'left' | 'right', teeth = 22, depth = 4, seed = 3): string {
  let s = seed;
  const rnd = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  const pts: string[] = [];
  const jag = (i: number) => (i % 2 ? depth * (0.6 + rnd() * 0.6) : rnd() * depth * 0.3);
  for (let i = 0; i <= teeth; i++) {
    const p = ((i / teeth) * 100).toFixed(2);
    const j = jag(i).toFixed(1);
    if (side === 'top') pts.push(`${p}% ${j}px`);
    if (side === 'bottom') pts.push(`${(100 - Number(p)).toFixed(2)}% calc(100% - ${j}px)`);
    if (side === 'left') pts.push(`${j}px ${(100 - Number(p)).toFixed(2)}%`);
    if (side === 'right') pts.push(`calc(100% - ${j}px) ${p}%`);
  }
  switch (side) {
    case 'top':
      return `polygon(${pts.join(', ')}, 100% 100%, 0 100%)`;
    case 'bottom':
      return `polygon(0 0, 100% 0, ${pts.join(', ')})`;
    case 'left':
      return `polygon(${pts.join(', ')}, 100% 0, 100% 100%)`;
    case 'right':
      return `polygon(0 0, ${pts.join(', ')}, 0 100%)`;
  }
}

/* ─── <TearButton> ───────────────────────────────────────────────────── */

const NOTCH = 7;
const bodyMask = `radial-gradient(circle at 100% 0, #0000 ${NOTCH}px, #000 ${NOTCH + 0.5}px) top / 100% 51% no-repeat, radial-gradient(circle at 100% 100%, #0000 ${NOTCH}px, #000 ${NOTCH + 0.5}px) bottom / 100% 51% no-repeat`;
const stubMask = `radial-gradient(circle at 0 0, #0000 ${NOTCH}px, #000 ${NOTCH + 0.5}px) top / 100% 51% no-repeat, radial-gradient(circle at 0 100%, #0000 ${NOTCH}px, #000 ${NOTCH + 0.5}px) bottom / 100% 51% no-repeat`;

export interface TearButtonProps {
  label: ReactNode;
  description?: ReactNode;
  stubLabel?: string;
  confirmedLabel?: ReactNode;
  confirmedDescription?: ReactNode;
  icon?: ReactNode;
  tone?: FxButtonTone;
  onConfirm?: () => void;
  /** Put the stub back after this many ms (0 = never). */
  resetAfter?: number;
  disabled?: boolean;
  className?: string;
  /** Accessible name of the stub. */
  ariaLabel?: string;
}

export function TearButton({
  label,
  description,
  stubLabel = 'Tear',
  confirmedLabel = 'Done',
  confirmedDescription,
  icon,
  tone = 'red',
  onConfirm,
  resetAfter = 0,
  disabled,
  className,
  ariaLabel,
}: TearButtonProps) {
  const t = BUTTON_TONE[tone];
  const [burst, setBurst] = useState(0);
  const { progress, tearing, torn, bind, reset } = useTear({
    axis: { x: 0.92, y: 0.39 },
    distance: 84,
    disabled,
    onTorn: () => {
      setBurst((b) => b + 1);
      onConfirm?.();
    },
  });
  const rotate = useTransform(progress, [0, 1], [0, 24]);
  const x = useTransform(progress, [0, 1], [0, 12]);

  useEffect(() => {
    if (!torn || !resetAfter) return;
    const id = window.setTimeout(reset, resetAfter);
    return () => window.clearTimeout(id);
  }, [torn, resetAfter, reset]);

  const surface: CSSProperties = { background: t.bg, color: t.fg };

  return (
    <div
      className={cn('relative inline-flex h-[68px] w-full max-w-[20rem] select-none', disabled && 'opacity-50', className)}
    >
      {/* body */}
      <div
        className="relative flex min-w-0 flex-1 items-center gap-3 overflow-hidden pl-4 pr-3"
        style={{
          ...surface,
          mask: bodyMask,
          WebkitMask: bodyMask,
          clipPath: tearing ? raggedEdge('right', 14, 3, 7) : undefined,
          borderRadius: '6px 0 0 6px',
        }}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-1.5 rounded-[3px] border border-current opacity-25"
        />
        {torn ? (
          <>
            <Check size={22} animate aria-hidden />
            <span className="min-w-0">
              <span className={cn(SIGN, 'block truncate text-[0.82rem]')}>{confirmedLabel}</span>
              {confirmedDescription && (
                <span className={cn(BODY, 'block truncate text-[0.72rem] opacity-80')}>{confirmedDescription}</span>
              )}
            </span>
          </>
        ) : (
          <>
            {icon && <span className="shrink-0">{icon}</span>}
            <span className="min-w-0">
              <span className={cn(SIGN, 'block truncate text-[0.82rem]')}>{label}</span>
              {description && <span className={cn(BODY, 'block truncate text-[0.72rem] opacity-80')}>{description}</span>}
            </span>
          </>
        )}
      </div>

      {/* perforation */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-2 right-[76px] w-0 border-l-2 border-dotted"
        style={{ borderColor: t.fg, opacity: torn ? 0 : 0.55 }}
      />

      {/* stub */}
      <div className="relative w-[76px] shrink-0">
        <PaperBurst burstKey={burst || null} count={16} spread={64} className="left-0" />
        <motion.div
          className="absolute inset-0"
          animate={torn ? { y: 240, rotate: 70, opacity: 0 } : { y: 0, rotate: 0, opacity: 1 }}
          transition={torn ? { duration: 0.75, ease: [0.55, 0, 1, 0.45] } : { duration: 0 }}
          style={{ transformOrigin: '0% 100%' }}
        >
          <motion.div
            role="button"
            tabIndex={disabled || torn ? -1 : 0}
            aria-label={ariaLabel ?? `${typeof label === 'string' ? label : 'Confirm'}: tear the stub to confirm`}
            aria-disabled={disabled || torn || undefined}
            {...bind}
            className={cn(
              'flex h-full w-full touch-none flex-col items-center justify-center gap-1 outline-none',
              'focus-visible:ring-2 focus-visible:ring-[rgb(var(--brand))] focus-visible:ring-offset-2',
              !disabled && !torn && 'cursor-grab active:cursor-grabbing'
            )}
            style={{
              ...surface,
              rotate,
              x,
              transformOrigin: '0% 100%',
              mask: stubMask,
              WebkitMask: stubMask,
              clipPath: tearing ? raggedEdge('left', 14, 3, 11) : undefined,
              borderRadius: '0 6px 6px 0',
              filter: 'brightness(1.08)',
            }}
          >
            <Scissors className="h-4 w-4" aria-hidden />
            <span className={cn(SIGN, 'text-[0.68rem]')}>{stubLabel}</span>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}

export default TearButton;

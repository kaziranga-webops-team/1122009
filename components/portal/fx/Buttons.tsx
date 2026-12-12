'use client';

/**
 * FX buttons, all painted signboards (cut corners, Akasha capitals):
 *
 *  - HoldButton      press and hold to confirm (destructive / weighty actions)
 *  - SlideToConfirm  drag the brass knob along a mekhela-trimmed track
 *  - SaveButton      idle → saving → "saved" stamp → idle (or controlled)
 *  - UndoButton      a kolam ring of 12 dots counts down; click to undo
 *  - ParticleButton  marigold / gamosa-red petal burst (the "Register" CTA)
 *
 * After KokonutUI hold-button, slide-to-confirm, save-button, undo-button
 * and particle-button (MIT), without cva / radix: inline tone map, plain
 * <button>. Only transform / opacity animate. Reduced motion respected.
 */

import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from 'framer-motion';
import { Check } from '@/components/icons/animated/check';
import { ArrowRight } from '@/components/icons/animated/arrow-right';
import { LoaderCircle } from '@/components/icons/animated/loader-circle';
import { Undo2 } from '@/components/icons/animated/undo-2';
import { RotateCcw } from '@/components/icons/animated/rotate-ccw';
import { cn } from '@/lib/core/utils';
import { RubberStamp, SIGN, cutCorners, haptic, useReducedMotionFlag } from './shared';
import { BUTTON_TONE, PaperBurst, svgUrl, type FxButtonTone } from './ornament';

/* ─── Signboard base ─────────────────────────────────────────────────── */

const BASE = cn(
  SIGN,
  'relative inline-flex min-h-11 select-none items-center justify-center gap-2 overflow-hidden px-5 text-[0.8rem] leading-none',
  'transition-[transform,opacity] duration-150 active:translate-y-[1px] disabled:cursor-not-allowed disabled:opacity-50',
  'focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[rgb(var(--brand))]'
);

function boardStyle(tone: FxButtonTone, corner = 9): CSSProperties {
  const t = BUTTON_TONE[tone];
  return { background: t.bg, color: t.fg, clipPath: cutCorners(corner) };
}

/** Painted inner pinstripe that every signboard button carries. */
function Pinstripe() {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-[3px] border border-current opacity-25"
      style={{ clipPath: cutCorners(7) }}
    />
  );
}

/** The signature offset-print shadow for a primary CTA (on a wrapper, since clip-path would clip box-shadow). */
const SIGNATURE_FILTER = 'drop-shadow(3px 3px 0 rgb(28 19 12 / 0.85))';

/* ─── HoldButton ─────────────────────────────────────────────────────── */

export interface HoldButtonProps {
  children: ReactNode;
  holdingLabel?: ReactNode;
  confirmedLabel?: ReactNode;
  /** ms to hold. */
  duration?: number;
  onConfirm: () => void;
  tone?: FxButtonTone;
  icon?: ReactNode;
  disabled?: boolean;
  /** Back to idle after this many ms (0 = stay confirmed). */
  resetAfter?: number;
  className?: string;
}

const DOT_TEXTURE = svgUrl(
  `<svg xmlns='http://www.w3.org/2000/svg' width='8' height='8'><circle cx='4' cy='4' r='1' fill='#fff' fill-opacity='0.35'/></svg>`
);

export function HoldButton({
  children,
  holdingLabel = 'Keep holding…',
  confirmedLabel = 'Done',
  duration = 1200,
  onConfirm,
  tone = 'red',
  icon,
  disabled,
  resetAfter = 1800,
  className,
}: HoldButtonProps) {
  const progress = useMotionValue(0);
  const [state, setState] = useState<'idle' | 'holding' | 'done'>('idle');
  const run = useRef<ReturnType<typeof animate> | null>(null);
  const t = BUTTON_TONE[tone];

  const start = () => {
    if (disabled || state === 'done') return;
    setState('holding');
    haptic(6);
    run.current?.stop();
    run.current = animate(progress, 1, {
      duration: (duration / 1000) * (1 - progress.get()),
      ease: 'linear',
      onComplete: () => {
        setState('done');
        haptic(20);
        onConfirm();
      },
    });
  };

  const stop = () => {
    if (state !== 'holding') return;
    run.current?.stop();
    setState('idle');
    run.current = animate(progress, 0, { duration: 0.25, ease: 'easeOut' });
  };

  useEffect(() => {
    if (state !== 'done' || !resetAfter) return;
    const id = window.setTimeout(() => {
      progress.set(0);
      setState('idle');
    }, resetAfter);
    return () => window.clearTimeout(id);
  }, [state, resetAfter, progress]);

  useEffect(() => () => run.current?.stop(), []);

  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={typeof children === 'string' ? `${children} (press and hold)` : undefined}
      aria-live="polite"
      className={cn(BASE, 'touch-none', className)}
      style={boardStyle(tone)}
      onPointerDown={(e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        start();
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          e.preventDefault();
          start();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') stop();
      }}
      onBlur={stop}
    >
      {/* dark wash + marigold thread filling left → right */}
      <motion.span
        aria-hidden="true"
        className="absolute inset-0 origin-left"
        style={{ scaleX: progress, background: 'rgb(0 0 0 / 0.22)', backgroundImage: DOT_TEXTURE }}
      />
      <motion.span
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-1 origin-left"
        style={{ scaleX: progress, background: t.fill }}
      />
      <Pinstripe />
      <span className="relative inline-flex items-center gap-2">
        {state === 'done' ? <Check size={16} animate aria-hidden /> : icon}
        {state === 'done' ? confirmedLabel : state === 'holding' ? holdingLabel : children}
      </span>
    </button>
  );
}

/* ─── SlideToConfirm ─────────────────────────────────────────────────── */

export interface SlideToConfirmProps {
  label?: ReactNode;
  confirmedLabel?: ReactNode;
  onConfirm: () => void;
  tone?: FxButtonTone;
  disabled?: boolean;
  resetAfter?: number;
  className?: string;
}

const KNOB = 52;

export function SlideToConfirm({
  label = 'Slide to confirm',
  confirmedLabel = 'Confirmed',
  onConfirm,
  tone = 'forest',
  disabled,
  resetAfter = 0,
  className,
}: SlideToConfirmProps) {
  const reduce = useReducedMotionFlag();
  const trackRef = useRef<HTMLDivElement>(null);
  const [max, setMax] = useState(240);
  const [done, setDone] = useState(false);
  const x = useMotionValue(0);
  const labelOpacity = useTransform(x, [0, max * 0.6], [1, 0]);
  const fillScale = useTransform(x, (v) => (v + KNOB) / (max + KNOB));
  const t = BUTTON_TONE[tone];

  useLayoutEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const measure = () => setMax(Math.max(el.clientWidth - KNOB - 8, 40));
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);

  const complete = useCallback(() => {
    if (done) return;
    setDone(true);
    haptic(18);
    animate(x, max, { duration: reduce ? 0 : 0.15 });
    onConfirm();
  }, [done, max, onConfirm, reduce, x]);

  useEffect(() => {
    if (!done || !resetAfter) return;
    const id = window.setTimeout(() => {
      setDone(false);
      animate(x, 0, { duration: reduce ? 0 : 0.3 });
    }, resetAfter);
    return () => window.clearTimeout(id);
  }, [done, resetAfter, reduce, x]);

  return (
    <div
      ref={trackRef}
      className={cn(
        'relative h-[60px] w-full max-w-sm select-none overflow-hidden rounded-[10px] border border-hairline bg-surface-sunken p-1',
        disabled && 'opacity-50',
        className
      )}
    >
      {/* mekhela-style temple teeth along the track edges */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[6px] opacity-40"
        style={{ backgroundImage: 'linear-gradient(135deg, var(--kz-brass,#9c5d14) 25%, transparent 25%), linear-gradient(225deg, var(--kz-brass,#9c5d14) 25%, transparent 25%)', backgroundSize: '10px 10px' }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[6px] opacity-40"
        style={{ backgroundImage: 'linear-gradient(45deg, var(--kz-brass,#9c5d14) 25%, transparent 25%), linear-gradient(-45deg, var(--kz-brass,#9c5d14) 25%, transparent 25%)', backgroundSize: '10px 10px', backgroundPosition: '0 4px' }}
      />
      <motion.span
        aria-hidden="true"
        className="absolute inset-1 origin-left rounded-[7px]"
        style={{ scaleX: fillScale, background: t.bg, opacity: 0.9 }}
      />
      <motion.span
        aria-hidden="true"
        className={cn(SIGN, 'pointer-events-none absolute inset-0 grid place-items-center pl-12 text-[0.74rem] text-ink-muted')}
        style={{ opacity: done ? 0 : labelOpacity }}
      >
        {label}
      </motion.span>
      {done && (
        <span className={cn(SIGN, 'absolute inset-0 grid place-items-center text-[0.78rem]')} style={{ color: t.fg }} aria-live="polite">
          <span className="inline-flex items-center gap-2">
            <Check size={16} animate aria-hidden /> {confirmedLabel}
          </span>
        </span>
      )}
      <motion.button
        type="button"
        disabled={disabled || done}
        aria-label={typeof label === 'string' ? `${label}. Press Enter to confirm.` : 'Confirm'}
        drag={disabled || done || reduce ? false : 'x'}
        dragConstraints={{ left: 0, right: max }}
        dragElastic={0.04}
        dragMomentum={false}
        onDragEnd={() => {
          if (x.get() >= max * 0.88) complete();
          else animate(x, 0, { type: 'spring', stiffness: 500, damping: 32 });
        }}
        onClick={() => {
          if (reduce && !done) complete();
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            complete();
          } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            const next = Math.min(x.get() + max / 4, max);
            animate(x, next, { duration: 0.12 });
            if (next >= max) complete();
          } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            animate(x, Math.max(x.get() - max / 4, 0), { duration: 0.12 });
          }
        }}
        style={{
          x,
          width: KNOB,
          clipPath: cutCorners(8),
          background: 'linear-gradient(180deg, var(--kz-brass-light,#e3a936), var(--kz-brass,#9c5d14))',
        }}
        className="relative z-10 grid h-full cursor-grab place-items-center text-[var(--kz-ink,#1c130c)] outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--brand))] active:cursor-grabbing"
      >
        <span aria-hidden="true" className="absolute inset-[3px] border border-current opacity-30" style={{ clipPath: cutCorners(6) }} />
        {done ? <Check size={20} aria-hidden /> : <ArrowRight size={20} animateOnHover aria-hidden />}
      </motion.button>
    </div>
  );
}

/* ─── SaveButton ─────────────────────────────────────────────────────── */

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export interface SaveButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick' | 'children'> {
  /** Uncontrolled: await this; the button runs its own states. */
  onSave?: () => Promise<unknown> | unknown;
  /** Controlled status (ignores onSave's states). */
  status?: SaveStatus;
  label?: ReactNode;
  savingLabel?: ReactNode;
  savedLabel?: ReactNode;
  errorLabel?: ReactNode;
  tone?: FxButtonTone;
  onClick?: React.MouseEventHandler<HTMLButtonElement>;
}

export function SaveButton({
  onSave,
  status: statusProp,
  label = 'Save',
  savingLabel = 'Saving',
  savedLabel = 'Saved',
  errorLabel = 'Try again',
  tone = 'forest',
  className,
  disabled,
  onClick,
  type = 'button',
  ...rest
}: SaveButtonProps) {
  const reduce = useReducedMotionFlag();
  const [inner, setInner] = useState<SaveStatus>('idle');
  const status = statusProp ?? inner;
  const alive = useRef(true);
  useEffect(() => () => void (alive.current = false), []);

  useEffect(() => {
    if (statusProp !== undefined || inner !== 'saved') return;
    const id = window.setTimeout(() => alive.current && setInner('idle'), 1800);
    return () => window.clearTimeout(id);
  }, [inner, statusProp]);

  const handle = async (e: React.MouseEvent<HTMLButtonElement>) => {
    onClick?.(e);
    if (!onSave || status === 'saving') return;
    setInner('saving');
    try {
      await onSave();
      if (alive.current) setInner('saved');
    } catch {
      if (alive.current) setInner('error');
    }
  };

  const content: Record<SaveStatus, ReactNode> = {
    idle: label,
    saving: (
      <>
        <LoaderCircle size={15} animate loop aria-hidden /> {savingLabel}
      </>
    ),
    saved: (
      <>
        <Check size={15} animate aria-hidden /> {savedLabel}
      </>
    ),
    error: (
      <>
        <RotateCcw size={15} aria-hidden /> {errorLabel}
      </>
    ),
  };

  return (
    <span className="relative inline-flex">
      <button
        type={type}
        disabled={disabled || status === 'saving'}
        aria-busy={status === 'saving' || undefined}
        className={cn(BASE, className)}
        style={boardStyle(status === 'error' ? 'red' : tone)}
        onClick={handle}
        {...rest}
      >
        <Pinstripe />
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={status}
            className="relative inline-flex items-center gap-2"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -10 }}
            transition={{ duration: 0.16 }}
          >
            {content[status]}
          </motion.span>
        </AnimatePresence>
      </button>
      <span className="sr-only" aria-live="polite">
        {status === 'saved' ? 'Saved' : status === 'error' ? 'Save failed' : ''}
      </span>
      {/* the "SAVED" rubber stamp thumps beside the button */}
      <AnimatePresence>
        {status === 'saved' && !reduce && (
          <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute -right-3 -top-3"
            initial={{ scale: 2, opacity: 0, rotate: -20 }}
            animate={{ scale: 1, opacity: 0.9, rotate: -10 }}
            exit={{ opacity: 0 }}
            transition={{ type: 'spring', stiffness: 600, damping: 18 }}
          >
            <RubberStamp color="var(--kz-red,#c8102e)" rotate={0} className="bg-surface-raised px-1.5 py-0.5 text-[0.55rem]">
              Saved
            </RubberStamp>
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}

/* ─── UndoButton ─────────────────────────────────────────────────────── */

export interface UndoButtonProps {
  onUndo: () => void;
  /** Called when the window runs out without an undo. */
  onExpire?: () => void;
  /** ms. */
  duration?: number;
  label?: ReactNode;
  /** Text before the button, e.g. "Event deleted". */
  message?: ReactNode;
  className?: string;
}

const RING_DOTS = 12;

export function UndoButton({ onUndo, onExpire, duration = 5000, label = 'Undo', message, className }: UndoButtonProps) {
  const [left, setLeft] = useState(duration);
  const [paused, setPaused] = useState(false);
  const [over, setOver] = useState(false);
  const expire = useRef(onExpire);
  expire.current = onExpire;

  useEffect(() => {
    if (paused || over) return;
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      setLeft((l) => {
        const next = l - (now - last);
        last = now;
        if (next <= 0) {
          setOver(true);
          return 0;
        }
        return next;
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [paused, over]);

  useEffect(() => {
    if (over) expire.current?.();
  }, [over]);

  if (over) return null;
  const frac = left / duration;
  const secs = Math.ceil(left / 1000);

  return (
    <div
      className={cn('inline-flex items-center gap-3 rounded-full border border-hairline bg-surface-raised py-1 pl-4 pr-1 text-ink', className)}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {message && <span className="font-[family-name:var(--kz-f-body)] text-[0.88rem]">{message}</span>}
      <button
        type="button"
        onClick={() => {
          setOver(true);
          onUndo();
        }}
        className={cn(
          SIGN,
          'relative inline-flex min-h-10 items-center gap-2 rounded-full px-3 text-[0.72rem] text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--brand))]'
        )}
        style={{ background: 'var(--kz-ink,#1c130c)' }}
        aria-label={`${typeof label === 'string' ? label : 'Undo'} (${secs} seconds left)`}
      >
        {/* kolam ring: 12 dots, one fades out per twelfth of the time */}
        <span aria-hidden="true" className="relative h-6 w-6">
          {Array.from({ length: RING_DOTS }, (_, i) => {
            const a = (i / RING_DOTS) * Math.PI * 2 - Math.PI / 2;
            const on = frac > i / RING_DOTS;
            return (
              <span
                key={i}
                className="absolute h-[3px] w-[3px] rounded-full transition-opacity duration-300"
                style={{
                  left: Math.round((12 + Math.cos(a) * 10 - 1.5) * 100) / 100,
                  top: Math.round((12 + Math.sin(a) * 10 - 1.5) * 100) / 100,
                  background: 'var(--kz-marigold,#f6b51e)',
                  opacity: on ? 1 : 0.18,
                }}
              />
            );
          })}
          <span className="absolute inset-0 grid place-items-center">
            <Undo2 size={12} animateOnHover aria-hidden />
          </span>
        </span>
        {label}
        <span className="tabular-nums opacity-70">{secs}</span>
      </button>
    </div>
  );
}

/* ─── ParticleButton ─────────────────────────────────────────────────── */

export interface ParticleButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: FxButtonTone;
  icon?: ReactNode;
  /** Petals instead of paper bits (default true). */
  petals?: boolean;
  /** The offset-print signature shadow — use on the ONE primary CTA of a screen. */
  signature?: boolean;
  size?: 'md' | 'lg';
}

export function ParticleButton({
  tone = 'red',
  icon,
  petals = true,
  signature = false,
  size = 'md',
  className,
  children,
  onClick,
  disabled,
  type = 'button',
  ...rest
}: ParticleButtonProps) {
  const [burst, setBurst] = useState(0);
  return (
    <span className="relative inline-flex" style={signature ? { filter: SIGNATURE_FILTER } : undefined}>
      <button
        type={type}
        disabled={disabled}
        className={cn(BASE, size === 'lg' && 'min-h-[52px] px-7 text-[0.9rem]', className)}
        style={boardStyle(tone, size === 'lg' ? 11 : 9)}
        onClick={(e) => {
          setBurst((b) => b + 1);
          haptic(10);
          onClick?.(e);
        }}
        {...rest}
      >
        <Pinstripe />
        {icon && <span className="relative shrink-0">{icon}</span>}
        <span className="relative">{children}</span>
      </button>
      <PaperBurst burstKey={burst || null} petals={petals} count={20} spread={78} />
    </span>
  );
}

'use client';

/**
 * SaveButton: idle → saving → "saved" stamp → idle (or controlled).
 *
 * After KokonutUI save-button (MIT), without cva / radix: inline tone map,
 * plain <button>. Only transform / opacity animate. Reduced motion respected.
 */

import React, { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check } from '@/components/icons/animated/check';
import { LoaderCircle } from '@/components/icons/animated/loader-circle';
import { RotateCcw } from '@/components/icons/animated/rotate-ccw';
import { cn } from '@/lib/core/utils';
import { RubberStamp, useReducedMotionFlag } from '../shared';
import type { FxButtonTone } from '@/components/portal/fx/ornament/constants';
import { BASE } from './constants';
import { boardStyle } from './utils';
import { Pinstripe } from './Pinstripe';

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

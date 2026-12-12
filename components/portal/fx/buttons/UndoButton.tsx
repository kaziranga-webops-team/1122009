'use client';

/**
 * UndoButton: a kolam ring of 12 dots counts down; click to undo.
 *
 * After KokonutUI undo-button (MIT), without cva / radix.
 */

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Undo2 } from '@/components/icons/animated/undo-2';
import { cn } from '@/lib/core/utils';
import { SIGN } from '../shared';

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

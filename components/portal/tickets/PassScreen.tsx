'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { useScrollLock } from '@/lib/core/scrollLock';

/**
 * The full screen a ticket is shown on: the house's green jaali, a heading, the
 * ticket and one marigold button. Used right after registering (with confetti)
 * and for "Your ticket" later. The button, Escape or a tap beside the ticket
 * closes it, and focus goes back to where it was.
 */
export function PassScreen({
  label,
  heading,
  ticket,
  doneLabel,
  onClose,
  children,
  overlay,
}: {
  /** The screen's name for screen readers. */
  label: string;
  heading?: React.ReactNode;
  ticket: React.ReactNode;
  doneLabel: string;
  onClose: () => void;
  /** Quieter actions under the button. */
  children?: React.ReactNode;
  /** Drawn over everything (confetti); it takes no taps. */
  overlay?: React.ReactNode;
}) {
  const reduce = useReducedMotion();
  const doneRef = useRef<HTMLButtonElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  // Read once, before the ticket takes the focus, so closing gives it back.
  const [opener] = useState(() => (typeof document === 'undefined' ? null : (document.activeElement as HTMLElement | null)));
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Callers pass a fresh arrow each render; a ref keeps the effect below to open and close only.
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useScrollLock(true);
  useEffect(() => {
    if (!mounted) return;
    doneRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current();
      // Keep focus on this screen's own controls.
      if (e.key !== 'Tab') return;
      const all = Array.from(boxRef.current?.querySelectorAll<HTMLElement>('a[href], button') ?? []);
      if (!all.length) return;
      const at = all.indexOf(document.activeElement as HTMLElement);
      e.preventDefault();
      all[(at + (e.shiftKey ? -1 : 1) + all.length) % all.length].focus();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      opener?.focus?.({ preventScroll: true });
    };
  }, [mounted, opener]);

  if (!mounted) return null;

  return createPortal(
    <motion.div
      ref={boxRef}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      data-lenis-prevent
      initial={reduce ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      className="ed-layer kz-jaali fixed inset-0 z-[120] overflow-y-auto overscroll-contain bg-[#0f5e48]"
    >
      <div
        onClick={(e) => e.target === e.currentTarget && onClose()}
        className="flex min-h-full flex-col items-center justify-center px-5 pb-[max(env(safe-area-inset-bottom),1.5rem)] pt-[max(env(safe-area-inset-top),1.5rem)]"
      >
        {heading && <div className="mb-5 max-w-md text-center text-white">{heading}</div>}
        <motion.div
          className="w-full max-w-[20rem]"
          initial={reduce ? false : { y: 24, scale: 0.96 }}
          animate={{ y: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 20 }}
        >
          {ticket}
        </motion.div>
        <button
          ref={doneRef}
          type="button"
          onClick={onClose}
          className="mt-5 h-12 w-full max-w-[20rem] rounded-[12px] bg-[#f6b51e] text-[1rem] font-bold text-[#1c130c] transition-colors hover:bg-[#ffc63d] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        >
          {doneLabel}
        </button>
        {children}
      </div>
      {overlay}
    </motion.div>,
    document.body
  );
}

/** The quiet links under the button. */
export const PASS_LINK =
  'mt-1 inline-flex min-h-11 items-center gap-2 px-3 text-[0.9rem] font-semibold text-white underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-white';

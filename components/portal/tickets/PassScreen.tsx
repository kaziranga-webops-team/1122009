'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { Share2 } from 'lucide-react';
import { useScrollLock } from '@/lib/core/scrollLock';
import { shareEvent } from '@/lib/portal/utils/shareEvent';
import type { EventItem } from '@/types/portal';
import { TicketPrinter } from './TicketPrinter';

/**
 * The full screen a ticket is shown on: the house's green jaali, a heading, the
 * ticket, Share and one marigold button. Used right after registering (`prints`: the
 * ticket comes out of a printer, then confetti) and for "Your ticket" later,
 * where the ticket is simply there. The button, Escape or a tap beside the ticket
 * closes it, and focus goes back to where it was.
 */
export function PassScreen({
  label,
  heading,
  ticket,
  event,
  prints,
  doneLabel,
  onClose,
  children,
  overlay,
}: {
  /** The screen's name for screen readers. */
  label: string;
  heading?: React.ReactNode;
  ticket: React.ReactNode;
  /** The ticket's event: what Share sends. */
  event: EventItem;
  /** The ticket prints out of a slot: only the first time, right after registering. */
  prints?: boolean;
  doneLabel: string;
  onClose: () => void;
  /** Quieter actions under the button. */
  children?: React.ReactNode;
  /** Drawn over everything once the ticket is out (confetti); it takes no taps. */
  overlay?: React.ReactNode;
}) {
  const reduce = useReducedMotion();
  const doneRef = useRef<HTMLButtonElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  // Read once, before the ticket takes the focus, so closing gives it back.
  const [opener] = useState(() => (typeof document === 'undefined' ? null : (document.activeElement as HTMLElement | null)));
  const [out, setOut] = useState(false);
  const printed = out || !prints || !!reduce;
  // Said on the button itself: a toast would sit under this screen.
  const [shareSays, setShareSays] = useState('Share');
  const share = async () => {
    const how = await shareEvent(event, `I'm going to ${event.name} with Kaziranga House. Join me!`);
    if (how === 'copied') setShareSays('Link copied');
    if (how === 'failed') setShareSays('Could not share');
  };
  useEffect(() => {
    if (shareSays === 'Share') return;
    const t = window.setTimeout(() => setShareSays('Share'), 2500);
    return () => window.clearTimeout(t);
  }, [shareSays]);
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
        {prints ? (
          <TicketPrinter printed={printed} onPrinted={() => setOut(true)}>
            {ticket}
          </TicketPrinter>
        ) : (
          <motion.div
            className="w-full max-w-[20rem]"
            initial={reduce ? false : { y: 24, scale: 0.96 }}
            animate={{ y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 20 }}
          >
            {ticket}
          </motion.div>
        )}
        <div className={`mt-5 flex w-full gap-3 ${prints ? 'max-w-[22.5rem]' : 'max-w-[20rem]'}`}>
          <button
            type="button"
            onClick={share}
            className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-[12px] border-2 border-[#f5e9cf]/70 text-[1rem] font-bold text-white transition-colors hover:border-white hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            {shareSays === 'Share' && <Share2 className="h-[1.125rem] w-[1.125rem]" aria-hidden />}
            <span aria-live="polite">{shareSays}</span>
          </button>
          <button
            ref={doneRef}
            type="button"
            onClick={onClose}
            className="h-12 flex-1 rounded-[12px] bg-[#f6b51e] text-[1rem] font-bold text-[#1c130c] transition-colors hover:bg-[#ffc63d] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            {doneLabel}
          </button>
        </div>
        {children}
      </div>
      {printed && overlay}
    </motion.div>,
    document.body
  );
}

/** The quiet links under the button. */
export const PASS_LINK =
  'mt-1 inline-flex min-h-11 items-center gap-2 px-3 text-[0.9rem] font-semibold text-white underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-white';

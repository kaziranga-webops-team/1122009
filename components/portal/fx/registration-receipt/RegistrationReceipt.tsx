'use client';

/**
 * <RegistrationReceipt> — the peak moment after a successful registration.
 *
 *  1. A railway-ticket receipt feeds out of a brass booking-office slot, line
 *     by line (after KokonutUI receipt-printer, MIT).
 *  2. It settles in place.
 *  3. The member tears off the counterfoil (drag down, click, or Enter): the
 *     perforation gives hole by hole, the stub falls away in marigold and
 *     gamosa-red paper bits.
 *  4. "You're in!" + Done → onDone().
 *
 * Skippable at any point (Skip button or Escape). Reduced motion: the final
 * ticket and the Done button, straight away.
 *
 * Heavy: load it with next/dynamic at the point of use, e.g.
 *   const RegistrationReceipt = dynamic(
 *     () => import('@/components/portal/fx/registration-receipt/RegistrationReceipt'), { ssr: false });
 */

import { useId, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '@/lib/core/utils';
import { SIGN, haptic, useReducedMotionFlag } from '@/components/portal/fx/shared';
import { Counterfoil } from './Counterfoil';
import { PrinterHead } from './PrinterHead';
import { TicketMain } from './TicketMain';
import type { RegistrationReceiptProps } from './types';
import { useReceiptFlow } from './useReceiptFlow';
import { bars } from './utils';
import { YoureIn } from './YoureIn';

export function RegistrationReceipt({ open, event, member, team, registrationId, onDone }: RegistrationReceiptProps) {
  const reduce = useReducedMotionFlag();
  const { mounted, phase, setPhase, doneRef, stubRef, bind, stubRotate, stubY } = useReceiptFlow({ open, reduce, onDone });
  const titleId = useId();

  const barcode = useMemo(() => bars(registrationId), [registrationId]);
  const shortId = registrationId.slice(-8).toUpperCase();
  const printed = phase !== 'printing';
  const stubGone = phase === 'torn' || phase === 'done';

  if (!mounted || !open) return null;

  // Stepped feed: a quick push, a short pause, like a dot-matrix head.

  const node = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-[120] overflow-y-auto"
    >
      <motion.div
        aria-hidden="true"
        className="fixed inset-0 bg-[rgb(10_15_28/0.72)]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.2 }}
      />

      <div
        // Once the ticket is out, a tap anywhere off it closes: the seat is already booked.
        onClick={(e) => {
          if (e.target === e.currentTarget && (phase === 'ready' || phase === 'done')) onDone();
        }}
        className="relative flex min-h-full flex-col items-center px-4 pb-6 pt-4 sm:pt-8 [@media(max-height:800px)]:[zoom:0.88] [@media(max-height:680px)]:[zoom:0.76]"
      >
        {phase !== 'done' && (
          <button
            type="button"
            onClick={() => (phase === 'ready' ? onDone() : setPhase('done'))}
            className={cn(
              SIGN,
              'absolute right-4 top-4 min-h-11 rounded-full px-4 text-[0.7rem] text-[var(--kz-cream,#f5e9cf)] opacity-80 transition-opacity hover:opacity-100 focus-visible:outline-2 focus-visible:outline-[var(--kz-marigold,#f6b51e)]'
            )}
          >
            {phase === 'ready' ? 'Close' : 'Skip'}
          </button>
        )}

        <h2 id={titleId} className="sr-only">
          Registration confirmed for {event.name}
        </h2>

        <div className="relative w-[min(23rem,calc(100vw-2rem))]">
          {/* brass booking-office printer */}
          <PrinterHead printed={printed} />

          {/* the paper, clipped to the slot while it prints */}
          <div className={cn('relative -mt-4 mx-4', phase === 'printing' ? 'overflow-hidden' : 'overflow-visible')}>
            <motion.div
              initial={reduce ? false : { y: '-100%' }}
              animate={
                reduce
                  ? { y: '0%' }
                  : phase === 'printing'
                    ? { y: '0%' }
                    : phase === 'stamping'
                      ? { y: '0%', x: [0, -3, 3, -1, 0] }
                      : { y: '0%' }
              }
              transition={
                phase === 'printing'
                  ? { duration: 1.05, ease: [0.16, 1, 0.3, 1] }
                  : { duration: 0.28 }
              }
              onAnimationComplete={() => {
                if (phase === 'printing') {
                  haptic(10);
                  setPhase('stamping');
                }
              }}
              className="relative pt-4"
            >
              {/* main ticket */}
              <TicketMain
                event={event}
                member={member}
                team={team}
                registrationId={registrationId}
                shortId={shortId}
                barcode={barcode}
              />

              {/* cut line and counterfoil stub */}
              <Counterfoil
                phase={phase}
                stubGone={stubGone}
                reduce={reduce}
                stubRef={stubRef}
                bind={bind}
                stubRotate={stubRotate}
                stubY={stubY}
                shortId={shortId}
              />
            </motion.div>
          </div>

          {/* You're in! */}
          <AnimatePresence>
            {phase === 'done' && <YoureIn event={event} reduce={reduce} doneRef={doneRef} onDone={onDone} />}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );

  return createPortal(node, document.body);
}

export default RegistrationReceipt;

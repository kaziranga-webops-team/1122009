'use client';

import type { RefObject } from 'react';
import { motion } from 'framer-motion';
import { PartyPopper } from '@/components/icons/animated/party-popper';
import { cn } from '@/lib/core/utils';
import { BODY, DISPLAY } from '@/components/portal/fx/shared';
import { Dhol, Japi } from '@/components/portal/patterns/SpotMotifs';
import type { RegistrationReceiptProps } from './types';

/** The end screen: "You're in!" with the Done button. */
export function YoureIn({
  event,
  reduce,
  doneRef,
  onDone,
}: {
  event: RegistrationReceiptProps['event'];
  reduce: boolean;
  doneRef: RefObject<HTMLButtonElement | null>;
  onDone: () => void;
}) {
  return (
    <motion.div
      onClick={onDone}
      className="relative mx-4 mt-4 grid cursor-pointer place-items-center text-center"
      initial={reduce ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
    >
      <span className="relative mb-2 flex items-end gap-3" aria-hidden="true">
        <Dhol size={44} />
        <Japi size={52} />
      </span>
      <p className={cn(DISPLAY, 'relative text-[2.1rem] leading-none text-[var(--kz-cream,#f5e9cf)]')}>
        You&rsquo;re in!
      </p>
      <p className={cn(BODY, 'relative mt-2 max-w-[18rem] text-[0.92rem] text-[var(--kz-cream,#f5e9cf)] opacity-85')}>
        You’re registered for {event.name}. See you on {event.date}.
      </p>
      <button
        ref={doneRef}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onDone();
        }}
        className="kz-btn kz-btn--red relative mt-5 min-h-11 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--kz-marigold,#f6b51e)]"
      >
        <PartyPopper size={18} animate aria-hidden /> Done
      </button>
      <p className={cn(BODY, 'relative mt-3 text-[0.8rem] text-[var(--kz-cream,#f5e9cf)] opacity-60')}>Tap anywhere to close</p>
    </motion.div>
  );
}

'use client';

import type { ReactNode } from 'react';

/**
 * A small printer, in a deeper shade of the green it stands on, working
 * through a strip of tickets. The member's own slides down out of the slot in
 * one long, soft movement and comes away; the next one, right behind it, stops
 * with its woven foot showing. The full height is kept from the start, so
 * nothing under it moves while it prints. The motion is CSS (`.ed-print` in
 * styles/portal/components.css), so it stays smooth while the page behind is
 * busy; reduced motion shows it already out.
 */
export function TicketPrinter({ children, printed, onPrinted }: { children: ReactNode; printed: boolean; onPrinted: () => void }) {
  return (
    <div className="w-full max-w-[22.5rem]">
      <div className="relative h-[4.25rem] rounded-[12px] border border-white/10 bg-[#08382b] px-5 pt-3 shadow-[0_16px_28px_-18px_rgba(0,0,0,0.65)]">
        <p role="status" className="text-center text-[1rem] font-semibold leading-7 text-[#f5e9cf]">
          {printed ? 'Your ticket is ready' : 'Printing your ticket'}
        </p>
        {/* the slot */}
        <span aria-hidden="true" className="absolute inset-x-3 bottom-3 h-1.5 rounded-[3px] bg-[#03170f] shadow-[0_1px_0_rgba(255,255,255,0.12)]" />
      </div>

      {/* Starts at the middle of the slot; what is above that line is still inside the printer. */}
      <div className="ed-print-window relative -mt-[15px] px-5 pb-[3.25rem]">
        <div className="ed-print relative" onAnimationEnd={(e) => e.animationName === 'ed-print-free' && onPrinted()}>
          {/* the next ticket on the strip: only its foot is ever seen */}
          <div aria-hidden="true" className="ed-woven absolute inset-x-0 bottom-full h-20 bg-[#fffdf6]" />
          <div className="ed-print-own">{children}</div>
        </div>
        {/* the slot's shade on the paper just under it */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-5 top-0 h-3 bg-gradient-to-b from-black/35 to-transparent" />
      </div>
    </div>
  );
}

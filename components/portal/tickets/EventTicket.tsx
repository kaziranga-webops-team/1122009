'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ChevronLeft } from 'lucide-react';
import type { EventItem, Registration } from '@/types/portal';
import { useAuth } from '@/context/AuthContext';
import { Avatar } from '@/components/portal/layout/Navbar';
import { Gamosa } from '@/components/kz/Motifs';
import { useScrollLock } from '@/lib/core/scrollLock';

/** A steady number from a string: the same ID always gives the same barcode. */
function hashOf(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** The booking ID printed on the ticket: the registration's ID, upper case, no spaces. */
export const bookingNo = (id: string) => id.replace(/[^a-z0-9]/gi, '').slice(0, 12).toUpperCase();

/** Bar and gap widths (1 to 3) for the decorative barcode, drawn from the ID. */
export function barsFor(id: string, count = 72): number[] {
  let x = hashOf(id) || 1;
  return Array.from({ length: count }, () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return 1 + ((x >>> 0) % 3);
  });
}

/*
 * The tear line's notches: a 14px-radius half circle cut from each side, at
 * the face's bottom corners and the stub's top corners, so together they make
 * one round hole on each edge. Each half of the box masks its own corner
 * (left and right halves, 51% wide so they overlap by a hair, no seam).
 */
const R = 14;
const notch = (y: '0' | '100%'): React.CSSProperties => {
  const m = `radial-gradient(circle ${R}px at 0 ${y}, #0000 ${R - 0.5}px, #000 ${R}px) left / 51% 100% no-repeat, radial-gradient(circle ${R}px at 100% ${y}, #0000 ${R - 0.5}px, #000 ${R}px) right / 51% 100% no-repeat`;
  return { WebkitMask: m, mask: m };
};
const NOTCH_BOTTOM = notch('100%');
const NOTCH_TOP = notch('0');

const ist = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', ...o });

/** Where it happens, as a person would say it. */
function placeOf(event: EventItem): string {
  if (event.venueType === 'LINK' || /^https?:\/\//i.test(event.venue || '')) {
    try {
      return `Online, ${new URL(event.venue).hostname.replace(/^www\./, '')}`;
    } catch {
      return 'Online';
    }
  }
  return event.venue || 'To be announced';
}

function Field({ label, children, wide }: { label: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? 'col-span-2' : undefined}>
      <dt className="text-[0.9rem] font-bold">{label}</dt>
      <dd className="mt-1 break-words text-[0.9rem] text-[#3d3a35]">{children}</dd>
    </div>
  );
}

/**
 * A registration as an e-ticket, kept for the fun of it. It takes the whole
 * screen: the house's forest green above, a white ticket with round notches
 * and a dashed tear line, a barcode drawn from the registration, and below,
 * who it belongs to and the way back. Nobody checks it at the door.
 */
export function TicketScreen({ reg, event, onClose }: { reg: Registration; event: EventItem; onClose: () => void }) {
  const reduce = useReducedMotion();
  const { user } = useAuth();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Callers pass a fresh arrow each render; a ref keeps the effect below to open and close only.
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  // The page behind stays put (one scrollbar: this screen's), and Escape goes back.
  useScrollLock(true);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!mounted) return null;

  const start = event.startDateTime ? new Date(event.startDateTime) : null;
  const when = start && !Number.isNaN(start.getTime()) ? start : null;
  const entry = reg.teamName ? `Team, ${reg.teamName}` : reg.registrationType === 'TEAM' ? 'Team' : 'Solo';

  return createPortal(
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`Your e-ticket for ${event.name}`}
      initial={reduce ? false : { y: '6%', opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      data-lenis-prevent
      className="fixed inset-0 z-[70] flex flex-col overflow-y-auto overscroll-contain bg-[#1c130c]"
    >
      {/* the green half: title bar, then the ticket centred in what is left,
          on the website's jaali lattice. The whole screen is about 680px
          tall, so a laptop or phone shows it without scrolling. */}
      <div className="kz-jaali flex flex-1 flex-col bg-[#0f5e48] px-5 pb-6 pt-[max(env(safe-area-inset-top),0.75rem)] text-white">
        <div className="mx-auto grid w-full max-w-md grid-cols-[2.5rem_1fr_2.5rem] items-center">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back"
            className="grid h-10 w-10 place-items-center rounded-full hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden />
          </button>
          <h2 className="text-center font-display text-[1.15rem] font-bold">Your e-ticket</h2>
        </div>

        <div className="flex flex-1 flex-col justify-center pt-4">
          <article className="mx-auto w-full max-w-md text-[#1c1a17]">
            {/* the face: real round notches cut into its bottom corners, so the
                jaali behind shows through them unbroken */}
            <div className="overflow-hidden rounded-t-[18px] bg-white" style={NOTCH_BOTTOM}>
              {/* a gamosa's red-on-white woven edge along the top */}
              <Gamosa thin className="w-full" />
              <div className="px-6 pb-6 pt-5">
                <h3 className="font-display text-[1.4rem] font-bold leading-snug">{event.name}</h3>
                <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3.5">
                  <Field label="Date">{when ? ist({ day: 'numeric', month: 'long', year: 'numeric' }).format(when) : 'To be announced'}</Field>
                  <Field label="Time">{when ? ist({ hour: 'numeric', minute: '2-digit' }).format(when) : 'To be announced'}</Field>
                  <Field label="Entry">{entry}</Field>
                  <Field label="Booking ID">{bookingNo(reg.id)}</Field>
                  <Field label="Place" wide>
                    {placeOf(event)}
                  </Field>
                </dl>
              </div>
            </div>

            {/* the stub: notches cut into its top corners; the tear line runs between them */}
            <div className="relative rounded-b-[18px] bg-white px-6 pb-6 pt-6" style={NOTCH_TOP}>
              <span aria-hidden="true" className="absolute inset-x-6 top-0 border-t-2 border-dashed border-[#d9d6cf]" />
              <div aria-hidden="true" className="flex h-14 items-stretch justify-between">
                {barsFor(reg.id).map((w, i) => (
                  <span key={i} className={i % 2 ? '' : 'bg-[#1c1a17]'} style={{ width: w * 1.5 }} />
                ))}
              </div>
            </div>
          </article>
        </div>
      </div>

      {/* the dark half: whose ticket it is, and the way back */}
      <div className="shrink-0 px-5 pb-[max(env(safe-area-inset-bottom),1rem)] pt-4 text-white">
        <div className="mx-auto max-w-md space-y-3">
          <div className="flex items-center gap-3.5 rounded-2xl bg-white/[0.07] px-4 py-3">
            <Avatar src={user?.avatarUrl} name={reg.nameSnapshot || user?.name || '?'} className="h-10 w-10 shrink-0 rounded-xl text-[0.95rem]" />
            <div className="min-w-0">
              <p className="truncate text-[0.95rem] font-semibold">{reg.nameSnapshot || user?.name}</p>
              <p className="truncate text-[0.8rem] text-white/60">{reg.emailSnapshot || bookingNo(reg.id)}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-2xl border border-white/25 py-3 text-[0.95rem] font-semibold hover:bg-white/[0.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
          >
            Back to my registrations
          </button>
          <p className="text-center text-[0.75rem] text-white/50">A keepsake from Kaziranga House. You don&apos;t need it to get in.</p>
        </div>
      </div>
    </motion.div>,
    document.body
  );
}

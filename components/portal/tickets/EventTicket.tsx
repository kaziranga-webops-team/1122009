'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ChevronLeft } from 'lucide-react';
import type { EventItem, Registration } from '@/types/portal';
import { useAuth } from '@/context/AuthContext';
import { Avatar } from '@/components/portal/layout/Navbar';
import { Gamosa } from '@/components/kz/Motifs';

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

  // The page behind stays put, and Escape goes back.
  useEffect(() => {
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current();
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener('keydown', onKey);
    };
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
      className="fixed inset-0 z-[70] flex flex-col overflow-y-auto bg-[#1c130c]"
    >
      {/* the green half: title bar and the ticket, on the website's jaali lattice */}
      <div className="kz-jaali bg-[#0f5e48] px-5 pb-8 pt-[max(env(safe-area-inset-top),1rem)] text-white">
        <div className="mx-auto grid max-w-md grid-cols-[2.5rem_1fr_2.5rem] items-center">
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

        {/* overflow-hidden turns the notch circles below into clean half-moons */}
        <article className="relative mx-auto mt-6 max-w-md overflow-hidden rounded-[18px] bg-white text-[#1c1a17]">
          {/* a gamosa's red-on-white woven edge along the top */}
          <Gamosa thin className="w-full" />
          <div className="px-6 pb-6 pt-5">
            <h3 className="font-display text-[1.45rem] font-bold leading-snug">{event.name}</h3>
            <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4">
              <Field label="Date">{when ? ist({ day: 'numeric', month: 'long', year: 'numeric' }).format(when) : 'To be announced'}</Field>
              <Field label="Time">{when ? ist({ hour: 'numeric', minute: '2-digit' }).format(when) : 'To be announced'}</Field>
              <Field label="Entry">{entry}</Field>
              <Field label="Booking ID">{bookingNo(reg.id)}</Field>
              <Field label="Place" wide>
                {placeOf(event)}
              </Field>
            </dl>
          </div>

          {/* the tear line: round notches cut from both edges, dashes between */}
          <div aria-hidden="true" className="relative h-8">
            <span className="absolute -left-4 top-1/2 h-8 w-8 -translate-y-1/2 rounded-full bg-[#0f5e48]" />
            <span className="absolute -right-4 top-1/2 h-8 w-8 -translate-y-1/2 rounded-full bg-[#0f5e48]" />
            <span className="absolute inset-x-7 top-1/2 border-t-2 border-dashed border-[#d9d6cf]" />
          </div>

          <div className="px-6 pb-6 pt-2">
            <div aria-hidden="true" className="flex h-14 items-stretch justify-between">
              {barsFor(reg.id).map((w, i) => (
                <span key={i} className={i % 2 ? '' : 'bg-[#1c1a17]'} style={{ width: w * 1.5 }} />
              ))}
            </div>
          </div>
        </article>
      </div>

      {/* the dark half: whose ticket it is, and the way back */}
      <div className="flex-1 px-5 pb-[max(env(safe-area-inset-bottom),1.5rem)] pt-6 text-white">
        <div className="mx-auto max-w-md space-y-4">
          <div className="flex items-center gap-4 rounded-2xl bg-white/[0.07] p-4">
            <Avatar src={user?.avatarUrl} name={reg.nameSnapshot || user?.name || '?'} className="h-12 w-12 shrink-0 rounded-xl text-[1rem]" />
            <div className="min-w-0">
              <p className="truncate text-[1rem] font-semibold">{reg.nameSnapshot || user?.name}</p>
              <p className="truncate text-[0.82rem] text-white/60">{reg.emailSnapshot || bookingNo(reg.id)}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-2xl border border-white/25 py-3.5 text-[0.95rem] font-semibold hover:bg-white/[0.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
          >
            Back to my registrations
          </button>
          <p className="text-center text-[0.78rem] text-white/50">A keepsake from Kaziranga House. You don&apos;t need it to get in.</p>
        </div>
      </div>
    </motion.div>,
    document.body
  );
}

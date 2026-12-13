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
 *     () => import('@/components/portal/fx/RegistrationReceipt'), { ssr: false });
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useTransform } from 'framer-motion';
import { Scissors } from 'lucide-react';
import { PartyPopper } from '@/components/icons/animated/party-popper';
import { cn } from '@/lib/core/utils';
import { BODY, DISPLAY, KZ, MONO, PRINT_SHADOW, SIGN, haptic, useReducedMotionFlag } from './shared';
import { KolamRule } from '@/components/portal/fx/ornament/KolamRule';
import { Rivets } from '@/components/portal/fx/ornament/Rivets';
import { WeaveBand } from '@/components/portal/fx/ornament/WeaveBand';
import { useTear } from './TearButton';
import { Dhol, Japi } from '@/components/portal/patterns/SpotMotifs';

export interface RegistrationReceiptProps {
  open: boolean;
  event: { name: string; date: string; venue: string; category?: string };
  member: { name: string; email: string; region?: string };
  team?: { name: string; members: string[] };
  registrationId: string;
  onDone: () => void;
}

type Phase = 'printing' | 'stamping' | 'ready' | 'torn' | 'done';

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Barcode bar widths (1–3px) and gaps, seeded by the registration id. */
function bars(id: string, n = 46) {
  let s = hash(id) || 1;
  return Array.from({ length: n }, () => {
    s = (s * 1103515245 + 12345) >>> 0;
    return { w: 1 + (s % 3), gap: 1 + ((s >> 3) % 2) };
  });
}

const PAPER = '#fbf3df';

function Row({ k, v, wide }: { k: string; v: React.ReactNode; wide?: boolean }) {
  return (
    <div className={cn('min-w-0', wide && 'col-span-2')}>
      <dt className={cn(SIGN, 'text-[0.58rem] opacity-60')}>{k}</dt>
      <dd className={cn(MONO, 'truncate text-[0.82rem] leading-tight')}>{v}</dd>
    </div>
  );
}

export function RegistrationReceipt({ open, event, member, team, registrationId, onDone }: RegistrationReceiptProps) {
  const reduce = useReducedMotionFlag();
  const [mounted, setMounted] = useState(false);
  const [phase, setPhase] = useState<Phase>('printing');
  const [burst, setBurst] = useState(0);
  const doneRef = useRef<HTMLButtonElement>(null);
  const stubRef = useRef<HTMLDivElement>(null);
  const titleId = React.useId();

  const { progress, tearing, bind, reset } = useTear({
    axis: { x: 0.35, y: 0.94 },
    distance: 80,
    disabled: phase !== 'ready',
    onTorn: () => {
      setBurst((b) => b + 1);
      setPhase('torn');
    },
  });
  const stubRotate = useTransform(progress, [0, 1], [0, -13]);
  const stubY = useTransform(progress, [0, 1], [0, 8]);

  useEffect(() => setMounted(true), []);

  // Fresh run each time it opens.
  useEffect(() => {
    if (!open) return;
    reset();
    setBurst(0);
    setPhase(reduce ? 'done' : 'printing');
  }, [open, reduce, reset]);

  // Torn → "You're in!" after the stub has fallen.
  useEffect(() => {
    if (phase !== 'torn') return;
    const id = window.setTimeout(() => setPhase('done'), 420);
    return () => window.clearTimeout(id);
  }, [phase]);

  // Stamp → ready.
  useEffect(() => {
    if (phase !== 'stamping') return;
    const id = window.setTimeout(() => setPhase('ready'), 280);
    return () => window.clearTimeout(id);
  }, [phase]);

  // Focus: the stub when ready, Done at the end.
  useEffect(() => {
    if (phase === 'ready') stubRef.current?.focus({ preventScroll: true });
    if (phase === 'done') window.setTimeout(() => { doneRef.current?.focus({ preventScroll: true }); doneRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 60);
  }, [phase]);

  // Lock page scroll; Escape skips, then closes.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      setPhase((p) => {
        if (p === 'done') {
          onDone();
          return p;
        }
        return 'done';
      });
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onDone]);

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
          <div
            className="relative z-10 h-[72px] rounded-t-[14px] rounded-b-[6px] px-5 pt-3"
            style={{
              background: `linear-gradient(180deg, ${KZ.brassLight} 0%, ${KZ.brass} 100%)`,
              boxShadow: 'inset 0 2px 0 rgb(255 255 255 / 0.35), inset 0 -3px 0 rgb(0 0 0 / 0.25), 0 14px 30px -14px rgb(0 0 0 / 0.6)',
            }}
          >
            <Rivets inset={7} />
            <div className="flex items-center justify-between">
              <span className={cn(SIGN, 'text-[0.6rem] text-[var(--kz-ink,#1c130c)] opacity-80')}>
                Booking office · Kaziranga House
              </span>
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-full transition-colors duration-300"
                style={{
                  background: printed ? '#3ddc84' : KZ.red,
                  boxShadow: `0 0 6px ${printed ? '#3ddc84' : '#ff4d5e'}`,
                }}
              />
            </div>
            {/* slot */}
            <span
              aria-hidden="true"
              className="absolute inset-x-6 bottom-3 h-2 rounded-full bg-[var(--kz-ink,#1c130c)]"
              style={{ boxShadow: 'inset 0 2px 3px rgb(0 0 0 / 0.8)' }}
            />
          </div>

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
              <div
                className="relative overflow-hidden text-[var(--kz-ink,#1c130c)]"
                style={{
                  background: PAPER,
                  boxShadow: PRINT_SHADOW,
                }}
              >
                <WeaveBand kind="mekhela" thickness={14} />
                <span className="absolute inset-y-0 left-0 top-[14px]">
                  <WeaveBand kind="gamosa" vertical thickness={8} className="h-full" />
                </span>
                <span className="absolute inset-y-0 right-0 top-[14px]">
                  <WeaveBand kind="gamosa" vertical thickness={8} className="h-full" />
                </span>

                <div className="relative px-6 pb-4 pt-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className={cn(SIGN, 'text-[0.6rem] opacity-70')}>Kaziranga House Railway</span>
                    <span className={cn(MONO, 'text-[0.66rem] opacity-70')}>No. {shortId}</span>
                  </div>
                  <p className={cn(DISPLAY, 'mt-1 text-[1.2rem] leading-[1.15]')}>{event.name}</p>

                  <KolamRule className="my-2 text-[var(--kz-brass,#9c5d14)]" />

                  <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5">
                    <Row k="From" v={member.region || 'Home station'} />
                    <Row k="To" v={event.venue} />
                    <Row k="Date" v={event.date} />
                    <Row k="PNR" v={registrationId.slice(0, 10).toUpperCase()} />
                    <Row k="Passenger" v={member.name} wide />
                    {team && (
                      <Row
                        k={`Team · ${team.members.length} ${team.members.length === 1 ? 'member' : 'members'}`}
                        v={
                          <>
                            {team.name}
                            {team.members.length > 0 && (
                              <span className="block truncate text-[0.72rem] opacity-70">{team.members.join(', ')}</span>
                            )}
                          </>
                        }
                        wide
                      />
                    )}
                  </dl>

                  {/* barcode */}
                  <div className="mt-3 flex h-7 items-stretch overflow-hidden" aria-hidden="true">
                    {barcode.map((b, i) => (
                      <span key={i} style={{ width: b.w, marginRight: b.gap, background: 'var(--kz-ink,#1c130c)' }} />
                    ))}
                  </div>
                  <p className={cn(MONO, 'mt-1 text-[0.6rem] tracking-[0.3em] opacity-70')}>{registrationId.toUpperCase()}</p>
                </div>
              </div>

              {/* cut line */}
              {!stubGone && (
                <div
                  aria-hidden="true"
                  className="relative flex items-center gap-2 px-3"
                  style={{ background: PAPER, height: 14 }}
                >
                  <Scissors className="h-3.5 w-3.5 shrink-0 -rotate-90 text-[var(--kz-ink,#1c130c)] opacity-60" />
                  <span className="flex-1 border-t-2 border-dashed border-[var(--kz-ink,#1c130c)] opacity-40" />
                </div>
              )}

              {/* counterfoil stub */}
              <div className="relative">
                <motion.div
                  animate={stubGone ? { y: 420, rotate: -34, opacity: 0 } : { y: 0, rotate: 0, opacity: 1 }}
                  transition={stubGone ? { duration: reduce ? 0 : 0.9, ease: [0.55, 0, 1, 0.45] } : { duration: 0 }}
                  style={{ transformOrigin: '100% 0%' }}
                  className={cn(stubGone && 'pointer-events-none absolute inset-x-0 top-0')}
                >
                  <motion.div
                    ref={stubRef}
                    role="button"
                    tabIndex={phase === 'ready' ? 0 : -1}
                    aria-label="Tear off the counterfoil"
                    aria-disabled={phase !== 'ready' || undefined}
                    {...bind}
                    className={cn(
                      'relative flex touch-none items-center justify-between gap-3 px-6 py-3 text-[var(--kz-ink,#1c130c)] outline-none',
                      'focus-visible:ring-2 focus-visible:ring-[var(--kz-marigold,#f6b51e)] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent',
                      phase === 'ready' && 'cursor-grab active:cursor-grabbing'
                    )}
                    style={{
                      background: PAPER,
                      rotate: stubRotate,
                      y: stubY,
                      transformOrigin: '100% 0%',
                      boxShadow: '3px 3px 0 rgb(28 19 12 / 0.6)',
                    }}
                  >
                    <span>
                      <span className={cn(SIGN, 'block text-[0.6rem] opacity-60')}>Counterfoil</span>
                      <span className={cn(MONO, 'block text-[0.82rem]')}>{shortId}</span>
                    </span>
                    <span className={cn(SIGN, 'text-right text-[0.64rem]')} style={{ color: KZ.red }}>
                      {phase === 'ready' ? (
                        <>
                          Tear here
                          <span className={cn(BODY, 'block normal-case tracking-normal opacity-70 text-[0.7rem] text-[var(--kz-ink,#1c130c)]')}>
                            drag down or press Enter
                          </span>
                        </>
                      ) : (
                        'Printing…'
                      )}
                    </span>
                  </motion.div>
                </motion.div>
              </div>
            </motion.div>
          </div>

          {/* You're in! */}
          <AnimatePresence>
            {phase === 'done' && (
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
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );

  return createPortal(node, document.body);
}

export default RegistrationReceipt;

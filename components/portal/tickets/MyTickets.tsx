'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { CalendarPlus, CalendarX2, WifiOff } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/portal/ui/Button';
import { ConfirmModal } from '@/components/portal/ui/ConfirmModal';
import { EmptyState } from '@/components/portal/ui/EmptyState';
import { Modal } from '@/components/portal/ui/Modal';
import { generateGoogleCalendarUrl } from '@/components/portal/events/activity-page/calendar';
import { RegistrationModal } from '@/components/portal/events/registration-modal/RegistrationModal';
import { SubmissionModal } from '@/components/portal/events/SubmissionModal';
import { TeamStatusPanel } from '@/components/portal/events/TeamStatusPanel';
import type { Registration } from '@/types/portal';
import { EventPass } from './EventPass';
import { FinishedList } from './FinishedList';
import { PASS_LINK, PassScreen } from './PassScreen';
import { splitTickets } from './ticketInfo';
import { TicketStub, type TicketAction } from './TicketStub';
import { useCancelRegistration } from './useCancelRegistration';
import { useMyRegistrations } from './useMyRegistrations';

const GRID = 'grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3';

/**
 * My registrations: what is ahead of you as small tickets, soonest first, and
 * what is over as a short list under them. Everything a ticket can do opens over
 * the page, so nobody loses their place.
 */
export function MyTickets() {
  const { user } = useAuth();
  const { tickets, loading, failed, reload } = useMyRegistrations(user);
  const { ahead, finished } = useMemo(() => splitTickets(tickets), [tickets]);
  const cancel = useCancelRegistration(user, reload);
  const [open, setOpen] = useState<{ show: Exclude<TicketAction, 'cancel'>; reg: Registration } | null>(null);

  if (!user) return null;

  const close = () => setOpen(null);
  const act = (action: TicketAction, reg: Registration) => (action === 'cancel' ? cancel.ask(reg) : setOpen({ show: action, reg }));
  const openEvent = open && tickets.find((t) => t.reg.id === open.reg.id)?.event;

  return (
    <div className="space-y-7">
      <header className="flex items-center justify-between gap-3">
        <h1 className="font-display text-[1.375rem] font-extrabold leading-tight text-ink sm:text-[1.625rem]">My registrations</h1>
        {tickets.length > 0 && (
          <Link href="/dashboard/events" className="inline-flex h-11 shrink-0 items-center text-[0.875rem] font-semibold text-brand hover:underline underline-offset-4">
            Find events
          </Link>
        )}
      </header>

      {loading ? (
        <div className={GRID} role="status" aria-label="Loading your registrations">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-[11.5rem] animate-pulse rounded-[16px] border border-hairline bg-surface-raised motion-reduce:animate-none" />
          ))}
        </div>
      ) : failed ? (
        <EmptyState
          icon={<WifiOff />}
          title="Your registrations did not load"
          description="They are safe. Check your internet and try again."
          action={
            <Button variant="primary" onClick={() => void reload()}>
              Try again
            </Button>
          }
        />
      ) : !tickets.length ? (
        <EmptyState
          icon={<CalendarX2 />}
          title="Nothing here yet"
          description="When you register for an event, your ticket is kept here."
          action={
            <Link href="/dashboard/events">
              <Button variant="primary">See events</Button>
            </Link>
          }
        />
      ) : (
        <>
          <section aria-labelledby="ahead">
            <h2 id="ahead" className="mb-3 text-[0.9375rem] font-bold text-ink">
              Coming up
            </h2>
            {ahead.length ? (
              <ul className={GRID}>
                {ahead.map(({ reg, event }) => event && (
                  <li key={reg.id}>
                    <TicketStub reg={reg} event={event} onAction={act} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[0.9375rem] text-ink-muted">
                Nothing coming up.{' '}
                <Link href="/dashboard/events" className="font-semibold text-brand hover:underline underline-offset-4">
                  See what&rsquo;s open
                </Link>
              </p>
            )}
          </section>

          {finished.length > 0 && (
            <section aria-labelledby="finished">
              <h2 id="finished" className="mb-3 text-[1rem] font-bold text-ink">
                Finished
              </h2>
              <FinishedList tickets={finished} />
            </section>
          )}
        </>
      )}

      {open && openEvent && (
        <>
          {open.show === 'ticket' && (
            <PassScreen
              label={`Your ticket for ${openEvent.name}`}
              ticket={<EventPass event={openEvent} name={open.reg.nameSnapshot || user.name} teamName={open.reg.teamName} registrationId={open.reg.id} />}
              event={openEvent}
              doneLabel="Close"
              onClose={close}
            >
              <a href={generateGoogleCalendarUrl(openEvent)} target="_blank" rel="noopener noreferrer" className={PASS_LINK}>
                <CalendarPlus className="h-4 w-4" aria-hidden /> Add to Google Calendar
              </a>
            </PassScreen>
          )}
          {open.show === 'team' && (
            <Modal isOpen onClose={close} title={open.reg.teamName ? `Team ${open.reg.teamName}` : 'Your team'}>
              <TeamStatusPanel registration={open.reg} event={openEvent} />
            </Modal>
          )}
          {open.show === 'work' && <SubmissionModal isOpen onClose={close} event={openEvent} registration={open.reg} onSuccess={reload} />}
          {open.show === 'edit' && (
            <RegistrationModal
              event={openEvent}
              existingRegistration={open.reg}
              isOpen
              onClose={close}
              onSuccess={() => {
                close();
                void reload();
              }}
            />
          )}
        </>
      )}

      <ConfirmModal
        isOpen={!!cancel.asking}
        onClose={() => cancel.ask(null)}
        onConfirm={cancel.confirm}
        title="Cancel this registration?"
        message={`You'll give up your seat for ${cancel.asking?.eventTitle || 'this event'}. You can register again while seats remain.`}
        confirmText="Yes, cancel it"
        cancelText="Keep my seat"
        variant="danger"
        isLoading={cancel.cancelling}
      />
    </div>
  );
}

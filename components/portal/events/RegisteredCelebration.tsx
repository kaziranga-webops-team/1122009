'use client';

import Link from 'next/link';
import { Confetti } from '@/components/portal/fx/ornament/Confetti';
import { EventPass } from '@/components/portal/tickets/EventPass';
import { PASS_LINK, PassScreen } from '@/components/portal/tickets/PassScreen';
import { useToast } from '@/components/portal/ui/Toast';
import type { EventItem, UserProfile } from '@/types/portal';
import type { RegistrationResult } from './registration-modal/types';

/**
 * What a member sees the moment they are registered, from Home or the event's
 * page: congratulations by name, their ticket printing out, then confetti. If some teammates
 * could not be invited it says so on closing, so nobody waits for a team that
 * was never asked.
 */
export function RegisteredCelebration({ event, result, user, onDone }: { event: EventItem; result: RegistrationResult; user: UserProfile; onDone: () => void }) {
  const toast = useToast();
  const close = () => {
    onDone();
    if (result.inviteProblems?.length) toast.error('Some teammates were not invited', result.inviteProblems.join(' '));
  };
  const first = user.name.trim().split(/\s+/)[0];

  return (
    <PassScreen
      label={`You're registered for ${event.name}`}
      heading={
        <>
          <h2 className="font-display text-[1.875rem] font-extrabold leading-[1.15] sm:text-[2.25rem]">
            Congratulations{first ? `, ${first}` : ''}!
          </h2>
          <p className="mt-2 text-[1.0625rem] leading-snug text-white/90">
            You&rsquo;re registered for <strong className="font-bold text-white">{event.name}</strong>. See you there!
          </p>
        </>
      }
      ticket={<EventPass event={event} name={user.name} teamName={result.teamName} registrationId={result.registrationId} />}
      event={event}
      prints
      doneLabel="Done"
      onClose={close}
      overlay={<Confetti />}
    >
      <Link href="/dashboard/my-registrations" onClick={close} className={PASS_LINK}>
        See all my registrations
      </Link>
    </PassScreen>
  );
}

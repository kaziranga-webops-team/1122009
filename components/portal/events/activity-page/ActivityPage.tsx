'use client';

import { useEffect, useRef, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { RegistrationModal, type RegistrationResult } from '@/components/portal/events/registration-modal/RegistrationModal';
import { SubmissionModal } from '@/components/portal/events/SubmissionModal';
import { ConfirmModal } from '@/components/portal/ui/ConfirmModal';
import { Button } from '@/components/portal/ui/Button';
import { EmptyState } from '@/components/portal/ui/EmptyState';
import { useToast } from '@/components/portal/ui/Toast';
import { RegisteredCelebration } from '@/components/portal/events/RegisteredCelebration';
import { ArrowLeft, CalendarX2 } from 'lucide-react';
import { getOptimizedImageUrl } from '@/lib/portal/utils/imageFormatter';
import { useActivityDetail } from '@/components/portal/events/activity-page/useActivityDetail';
import { useCancelRegistration } from '@/components/portal/events/activity-page/useCancelRegistration';
import { getActivityStatus } from '@/components/portal/events/activity-page/utils';
import { ActivitySkeleton } from '@/components/portal/events/activity-page/ActivitySkeleton';
import { EventHeader } from '@/components/portal/events/activity-page/EventHeader';
import { EventStory } from '@/components/portal/events/activity-page/EventStory';
import { Burst, Postmark } from '@/components/kz/Motifs';
import { TONE_INK, eventStatusView } from '@/components/portal/events/activity-page/eventStatus';
import { RegistrationPanel } from '@/components/portal/events/activity-page/RegistrationPanel';
import { MobileActionBar } from '@/components/portal/events/activity-page/MobileActionBar';
import { isFestival, lastEventsList } from '@/lib/portal/festivals';
import { getMainEvent } from '@/lib/portal/db/events';
import { googleFormLink } from '@/lib/forms/google';
import { isMockMode } from '@/lib/core/mode';
import { mockStore } from '@/lib/portal/firebase/mockStore';

/**
 * One event's page. On a laptop, the left holds the poster (a soft glow in
 * its own colours, no coloured frame) and, under it, registration in a
 * spotlight that stays in view while reading; the right reads top to bottom:
 * name and facts, then what it is about and how it runs (rounds), results
 * and guests. On a phone: poster, name and facts, about and rounds,
 * then registration; the register button also rides above the tab bar.
 */
export function ActivityPage() {
  const params = useParams();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const toast = useToast();
  const groupId = params.id as string;
  const subEventId = params.subEventId as string;

  // The festival it is part of, if any, named under the title with a way to its other events.
  const [festival, setFestival] = useState<{ id: string; name: string } | null>(null);
  useEffect(() => {
    if (!isFestival(groupId)) return setFestival(null);
    let live = true;
    const named = (g?: { id: string; name: string } | null) => {
      if (live) setFestival(g ? { id: g.id, name: g.name } : null);
    };
    if (isMockMode) named(mockStore.getMainEvents().find((g) => g.id === groupId));
    else getMainEvent(groupId).then(named, () => named(null));
    return () => {
      live = false;
    };
  }, [groupId]);

  const { event, isRegistered, myRegistration, loading, fetchDetail } = useActivityDetail({
    groupId,
    subEventId,
    user,
    authLoading,
  });
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [isSubmissionModalOpen, setIsSubmissionModalOpen] = useState(false);
  const { isCancelModalOpen, setIsCancelModalOpen, isCancelling, executeCancelRegistration } = useCancelRegistration({
    user,
    myRegistration,
    toast,
    fetchDetail,
  });
  const [showCalendarMenu, setShowCalendarMenu] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);
  // A registration just made: its ticket prints, and the member tears the stub.
  const [receipt, setReceipt] = useState<RegistrationResult | null>(null);

  // Team join query params
  const searchParams = useSearchParams();
  const joinTeamId = searchParams.get('teamId') || undefined;
  const joinInvitationId = searchParams.get('invitationId') || undefined;
  const isTeamJoin = !!(joinTeamId && joinInvitationId);

  // Auto-open registration modal when team join params are present
  useEffect(() => {
    if (isTeamJoin && event && !loading && !isRegistered && !googleFormLink(event.googleForm)) {
      setIsRegisterModalOpen(true);
    }
  }, [isTeamJoin, event, loading, isRegistered]);

  // "Register" on an event's card comes here with ?register=1: open the form
  // once, then drop it from the address so a refresh or going back doesn't.
  const wantsForm = searchParams.get('register') === '1';
  const formOpened = useRef(false);
  useEffect(() => {
    if (!wantsForm || !event || loading || formOpened.current) return;
    formOpened.current = true;
    window.history.replaceState(null, '', window.location.pathname);
    const { canRegister, googleForm } = getActivityStatus(event, isRegistered, null);
    if (canRegister && !googleForm) setIsRegisterModalOpen(true);
  }, [wantsForm, event, loading, isRegistered]);

  if (loading || authLoading) {
    return <ActivitySkeleton />;
  }

  if (!event) {
    return (
      <div className="mx-auto max-w-2xl py-10">
        <EmptyState
          icon={<CalendarX2 />}
          title="This event isn't here"
          description="It may have been removed, or the link is out of date."
          action={
            <Button variant="primary" onClick={() => router.push(lastEventsList())} leftIcon={<ArrowLeft className="h-4 w-4" />}>
              Back to events
            </Button>
          }
        />
      </div>
    );
  }

  const status = getActivityStatus(event, isRegistered, myRegistration);
  const { canRegister, closesSoon, closesIn, needsEntry, entryDue, venueHref, category } = status;
  const poster = !posterFailed ? getOptimizedImageUrl(event.coverImageUrl) : null;
  const statusView = eventStatusView(event, isRegistered);

  // Taking part. On a laptop it sits under the poster in a spotlight and stays
  // in view while reading; on a phone it follows the story (and Register also
  // rides above the tab bar).
  const panelProps = {
    event,
    isRegistered,
    myRegistration,
    status,
    toast,
    showCalendarMenu,
    setShowCalendarMenu,
    onOpenRegistration: () => setIsRegisterModalOpen(true),
    onOpenSubmission: () => setIsSubmissionModalOpen(true),
    onCancel: () => setIsCancelModalOpen(true),
  };
  const spotlight = (
    <div className="relative isolate overflow-hidden rounded-[18px] border border-[rgb(var(--brass-light)/0.7)] bg-surface-overlay p-5 shadow-[0_26px_50px_-30px_rgba(156,93,20,0.65)]">
      {/* the stage light: a warm marigold glow falling from above */}
      <span
        aria-hidden
        className="pointer-events-none absolute -top-28 left-1/2 -z-10 h-60 w-[130%] -translate-x-1/2 bg-[radial-gradient(closest-side,rgba(246,181,30,0.38),rgba(246,181,30,0))]"
      />
      <RegistrationPanel {...panelProps} />
    </div>
  );
  const panel = (
    <div className="rounded-[16px] border border-hairline bg-surface-raised p-5 shadow-[0_14px_34px_-24px_rgba(28,19,12,0.5)]">
      <RegistrationPanel
        event={event}
        isRegistered={isRegistered}
        myRegistration={myRegistration}
        status={status}
        toast={toast}
        showCalendarMenu={showCalendarMenu}
        setShowCalendarMenu={setShowCalendarMenu}
        onOpenRegistration={() => setIsRegisterModalOpen(true)}
        onOpenSubmission={() => setIsSubmissionModalOpen(true)}
        onCancel={() => setIsCancelModalOpen(true)}
      />
    </div>
  );

  return (
    <div className="mx-auto max-w-6xl pb-24 lg:pb-10">
      <button
        onClick={() => router.push(lastEventsList())}
        className="kz-focus kz-sign inline-flex min-h-10 items-center gap-1.5 text-[0.76rem] uppercase tracking-[0.08em] text-ink-muted transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        All events
      </button>

      <div className="mt-6 grid gap-10 lg:grid-cols-[20rem_minmax(0,1fr)] lg:gap-14">
        {/* ─── Left on a laptop: the poster, then registration, which stays in view while reading ─── */}
        <aside className="space-y-8">
          <div className="relative isolate mx-auto w-[min(20rem,82%)] lg:w-full">
            {/* a soft glow in the poster's own colours, so any palette sits well on the page */}
            {poster && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={poster}
                alt=""
                aria-hidden
                className="absolute inset-x-4 bottom-0 top-8 -z-10 h-[calc(100%-2rem)] w-[calc(100%-2rem)] rounded-[24px] object-cover opacity-60 blur-2xl saturate-150"
              />
            )}
            <div className="relative aspect-[4/5] overflow-hidden rounded-[16px] bg-surface-tint shadow-[0_28px_50px_-30px_rgba(0,0,0,0.6)] ring-1 ring-hairline">
              {poster ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={poster} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-xl" />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={poster}
                    alt={`Poster for ${event.name}`}
                    className="relative h-full w-full object-contain"
                    onError={() => setPosterFailed(true)}
                  />
                </>
              ) : (
                <div className="absolute inset-0 overflow-hidden bg-[#f6b51e]">
                  <Burst className="absolute -inset-1/4 h-[150%] w-[150%] opacity-40" />
                </div>
              )}
            </div>
            {/* a post-office mark struck over the poster's corner, in the status colour */}
            <span aria-hidden className="pointer-events-none absolute -bottom-6 -right-5 w-[5.4rem] rotate-[-12deg] opacity-90 drop-shadow-[0_1px_0_rgb(var(--surface))]">
              <Postmark
                bottom={statusView.rim}
                center={
                  <span className={statusView.stamp.length > 4 ? 'block text-[1.05em] leading-none' : 'block text-[1.5em] leading-none tracking-[0.06em]'}>
                    {statusView.stamp}
                  </span>
                }
                color={TONE_INK[statusView.tone]}
                className="w-full rounded-full bg-surface/85 text-[1.05rem]"
              />
            </span>
          </div>
          <div className="hidden lg:sticky lg:top-20 lg:block">{spotlight}</div>
        </aside>

        {/* ─── What it is, read top to bottom ─── */}
        <div className="min-w-0 space-y-12">
          <EventHeader
            event={event}
            festival={festival}
            category={category}
            venueHref={venueHref}
            statusView={statusView}
          />
          <EventStory event={event} />
          <div className="lg:hidden">{panel}</div>
        </div>
      </div>

      {/* ─── Phones: the next action in reach of the thumb, above the tab bar ─── */}
      {(canRegister || needsEntry) && (
        <MobileActionBar
          needsEntry={needsEntry}
          closesSoon={closesSoon}
          closesIn={closesIn}
          entryDue={entryDue}
          registrationDeadline={event.registrationDeadline}
          googleForm={status.googleForm}
          onRegister={() => setIsRegisterModalOpen(true)}
          onSubmitEntry={() => setIsSubmissionModalOpen(true)}
        />
      )}

      <RegistrationModal
        event={event}
        existingRegistration={myRegistration}
        isOpen={isRegisterModalOpen}
        onClose={() => setIsRegisterModalOpen(false)}
        onSuccess={(result) => {
          if (result) setReceipt(result);
          else toast.success('Details saved', 'Your registration is up to date.');
          fetchDetail();
        }}
        joinTeamId={joinTeamId}
        joinInvitationId={joinInvitationId}
      />

      {receipt && user && <RegisteredCelebration event={event} result={receipt} user={user} onDone={() => setReceipt(null)} />}

      <SubmissionModal
        isOpen={isSubmissionModalOpen}
        onClose={() => setIsSubmissionModalOpen(false)}
        event={event}
        registration={myRegistration}
        onSuccess={() => fetchDetail()}
      />

      <ConfirmModal
        isOpen={isCancelModalOpen}
        onClose={() => setIsCancelModalOpen(false)}
        onConfirm={executeCancelRegistration}
        title="Cancel your registration?"
        message="Your seat goes back to the pool straight away. You can register again while seats remain."
        confirmText="Cancel registration"
        cancelText="Keep my seat"
        variant="danger"
        isLoading={isCancelling}
      />
    </div>
  );
}

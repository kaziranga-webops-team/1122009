'use client';
export const dynamic = 'force-dynamic';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { RegistrationModal, type RegistrationResult } from '@/components/portal/events/registration-modal/RegistrationModal';
import { SubmissionModal } from '@/components/portal/events/SubmissionModal';
import { ConfirmModal } from '@/components/portal/ui/ConfirmModal';
import { Button } from '@/components/portal/ui/Button';
import { EmptyState } from '@/components/portal/ui/EmptyState';
import { useToast } from '@/components/portal/ui/Toast';
import { LazyRegistrationReceipt } from '@/components/portal/fx/lazy';
import { ArrowLeft, CalendarX2 } from 'lucide-react';
import { getOptimizedImageUrl } from '@/lib/portal/utils/imageFormatter';
import { formatDate } from '@/lib/portal/utils/formatDate';
import { useActivityDetail } from '@/components/portal/events/activity-page/useActivityDetail';
import { useCancelRegistration } from '@/components/portal/events/activity-page/useCancelRegistration';
import { getActivityStatus } from '@/components/portal/events/activity-page/utils';
import { ActivitySkeleton } from '@/components/portal/events/activity-page/ActivitySkeleton';
import { ActivityDetails } from '@/components/portal/events/activity-page/ActivityDetails';
import { RegistrationPanel } from '@/components/portal/events/activity-page/RegistrationPanel';
import { MobileActionBar } from '@/components/portal/events/activity-page/MobileActionBar';

/**
 * One activity's page: a hand-pasted poster beside what it is and when, the
 * description and guests below, and a ticket counter that holds the one
 * action that matters (register). On phones the register button rides in a
 * bar above the tab bar, in reach of the thumb.
 */
export default function SubEventDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const toast = useToast();
  const groupId = params.id as string;
  const subEventId = params.subEventId as string;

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
    if (isTeamJoin && event && !loading && !isRegistered) {
      setIsRegisterModalOpen(true);
    }
  }, [isTeamJoin, event, loading, isRegistered]);

  if (loading || authLoading) {
    return <ActivitySkeleton />;
  }

  if (!event) {
    return (
      <div className="mx-auto max-w-2xl py-10">
        <EmptyState
          icon={<CalendarX2 />}
          title="This activity isn't here"
          description="It may have been removed, or the link is out of date."
          action={
            <Button variant="primary" onClick={() => router.push(`/dashboard/events/${groupId}`)} leftIcon={<ArrowLeft className="h-4 w-4" />}>
              Back to the festival
            </Button>
          }
        />
      </div>
    );
  }

  const status = getActivityStatus(event, isRegistered, myRegistration);
  const { canRegister, closesSoon, closesIn, needsEntry, entryDue, venueHref, category } = status;
  const poster = !posterFailed ? getOptimizedImageUrl(event.coverImageUrl) : null;

  return (
    <div className="mx-auto max-w-6xl pb-28 lg:pb-10">
      <button
        onClick={() => router.push(`/dashboard/events/${groupId}`)}
        className="inline-flex min-h-10 items-center gap-1.5 text-caption font-semibold text-ink-muted transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        All activities
      </button>

      <div className="mt-3 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22.5rem] lg:gap-10">
        {/* ─── What it is ─── */}
        <ActivityDetails
          event={event}
          poster={poster}
          setPosterFailed={setPosterFailed}
          category={category}
          venueHref={venueHref}
        />

        {/* ─── Taking part: always in view on a laptop ─── */}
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

      {/* ─── Phones: the next action in reach of the thumb, above the tab bar ─── */}
      {(canRegister || needsEntry) && (
        <MobileActionBar
          needsEntry={needsEntry}
          closesSoon={closesSoon}
          closesIn={closesIn}
          entryDue={entryDue}
          registrationDeadline={event.registrationDeadline}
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

      {receipt && user && (
        <LazyRegistrationReceipt
          open
          event={{ name: event.name, date: formatDate(event.startDateTime), venue: venueHref ? 'Online' : event.venue || 'To be announced', category }}
          member={{ name: user.name, email: user.email, region: receipt.region }}
          team={receipt.teamName ? { name: receipt.teamName, members: [user.email, ...receipt.teammates] } : undefined}
          registrationId={receipt.registrationId}
          onDone={() => {
            setReceipt(null);
            toast.success("You're registered", `See it any time under My tickets.`);
          }}
        />
      )}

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

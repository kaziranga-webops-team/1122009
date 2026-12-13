'use client';
export const dynamic = 'force-dynamic';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { getListableEventDocs } from '@/lib/portal/listableEvents';
import { EventItem, Registration } from '@/types/portal';
import { isMockMode } from '@/lib/firebase';
import { getDoc, getDocs, query, where, updateDoc, increment } from 'firebase/firestore';
import { getAllEventsGroupRef, getEventRef, getEventsCollectionRef, getRegistrationsCollectionRef, getRegistrationRef, DEFAULT_TENURE_ID, DEFAULT_MAIN_EVENT_ID } from '@/lib/portal/firebase/paths';
import { mockStore } from '@/lib/portal/firebase/mockStore';
import { EventStatusBadge } from '@/components/portal/events/EventStatusBadge';
import { RegistrationModal, type RegistrationResult } from '@/components/portal/events/RegistrationModal';
import { SubmissionModal } from '@/components/portal/events/SubmissionModal';
import { ConfirmModal } from '@/components/portal/ui/ConfirmModal';
import { Button } from '@/components/portal/ui/Button';
import { EmptyState } from '@/components/portal/ui/EmptyState';
import { Skeleton } from '@/components/portal/ui/Skeleton';
import { useToast } from '@/components/portal/ui/Toast';
import { LazyRegistrationReceipt } from '@/components/portal/fx/lazy';
import { GamosaBorder } from '@/components/portal/patterns';
import { Burst } from '@/components/kz/Motifs';
import { cn } from '@/lib/utils';
import {
  Calendar,
  MapPin,
  Users,
  Clock,
  ArrowLeft,
  FileText,
  ExternalLink,
  UploadCloud,
  CalendarX2,
  Share2,
  CalendarPlus,
  Ticket,
  Check,
} from 'lucide-react';
import { getOptimizedImageUrl } from '@/lib/portal/utils/imageFormatter';
import { formatDate } from '@/lib/portal/utils/formatDate';
import { CountdownTimer } from '@/components/portal/events/CountdownTimer';
import { ResultsPanel } from '@/components/portal/events/ResultsPanel';
import { useSafeHtml } from '@/lib/safeHtml';

/** An event's description, cleaned of anything but formatting before it is shown. */
function SafeDescription({ html, className }: { html: string; className?: string }) {
  const safe = useSafeHtml(html);
  return <div className={className} dangerouslySetInnerHTML={safe} />;
}

function formatGoogleCalendarDate(d: string | Date): string {
  const date = new Date(d);
  return date.toISOString().replace(/-|:|\.\d+/g, '');
}

function generateGoogleCalendarUrl(event: EventItem): string {
  const start = formatGoogleCalendarDate(event.startDateTime);
  const end = formatGoogleCalendarDate(
    event.endDateTime || new Date(new Date(event.startDateTime).getTime() + 2 * 60 * 60 * 1000)
  );
  const title = encodeURIComponent(event.name);
  const details = encodeURIComponent(
    `Kaziranga House Intra-House Event: ${event.name}\n${typeof window !== 'undefined' ? window.location.href : ''}`
  );
  const location = encodeURIComponent(event.venue || 'Kaziranga House, IIT Madras');
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${start}/${end}&details=${details}&location=${location}`;
}

function downloadIcsFile(event: EventItem) {
  const start = formatGoogleCalendarDate(event.startDateTime);
  const end = formatGoogleCalendarDate(
    event.endDateTime || new Date(new Date(event.startDateTime).getTime() + 2 * 60 * 60 * 1000)
  );
  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Kaziranga House//Event Arena//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${event.id}-${Date.now()}@kaziranga-arena`,
    `DTSTAMP:${formatGoogleCalendarDate(new Date())}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${event.name.replace(/,/g, '\\,')}`,
    `DESCRIPTION:Kaziranga House Event: ${event.name.replace(/,/g, '\\,')}`,
    `LOCATION:${(event.venue || 'Kaziranga House, IIT Madras').replace(/,/g, '\\,')}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${event.name.toLowerCase().replace(/[^a-z0-9]/g, '_')}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/** "Sports & Fitness" from a string or a list. */
const categoryText = (c: EventItem['category']) => (Array.isArray(c) ? c.join(' · ') : c || '');

/** How people take part: on their own, or as a team of so many. */
function formatText(event: EventItem): string {
  if (event.registrationType !== 'TEAM') return 'Individual';
  const lo = event.minimumTeamSize || 1;
  const hi = event.maximumTeamSize || lo;
  return lo === hi ? `Teams of ${hi}` : `Teams of ${lo}–${hi}`;
}

/** "in 20 hours", "in 3 days", "tomorrow": how far off a date is, within a fortnight. */
function relTime(iso: string | null | undefined): string {
  if (!iso) return '';
  const ms = new Date(iso).getTime() - Date.now();
  if (!Number.isFinite(ms) || ms <= 0 || ms > 14 * 86400000) return '';
  const h = Math.round(ms / 3600000);
  if (h < 1) return 'within the hour';
  if (h < 24) return `in ${h} ${h === 1 ? 'hour' : 'hours'}`;
  const d = Math.round(h / 24);
  return d === 1 ? 'tomorrow' : `in ${d} days`;
}

/** One fact in the masthead: a small signwriter label over the value. */
function Fact({ icon: Icon, label, children }: { icon: React.ElementType; label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="flex items-center gap-1.5 text-caption text-ink-faint">
        <Icon className="h-3.5 w-3.5" aria-hidden />
        {label}
      </dt>
      <dd className="mt-1 text-[0.95rem] font-semibold leading-snug text-ink break-words">{children}</dd>
    </div>
  );
}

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

  const [event, setEvent] = useState<EventItem | null>(null);
  const [isRegistered, setIsRegistered] = useState(false);
  const [myRegistration, setMyRegistration] = useState<Registration | null>(null);
  const [loading, setLoading] = useState(true);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [isSubmissionModalOpen, setIsSubmissionModalOpen] = useState(false);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [showCalendarMenu, setShowCalendarMenu] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);
  // A registration just made: its ticket prints, and the member tears the stub.
  const [receipt, setReceipt] = useState<RegistrationResult | null>(null);

  // Team join query params
  const searchParams = useSearchParams();
  const joinTeamId = searchParams.get('teamId') || undefined;
  const joinInvitationId = searchParams.get('invitationId') || undefined;
  const isTeamJoin = !!(joinTeamId && joinInvitationId);

  const fetchDetail = async () => {
    setLoading((was) => was && !event);
    if (isMockMode) {
      const allEvents = mockStore.getEvents();
      const evData = allEvents.find(e => e.id === subEventId || e.slug === subEventId) || null;
      setEvent(evData);

      if (user && evData) {
        const regs = mockStore.getRegistrationsForUser(user.uid);
        const myReg = regs.find(r => (r.eventId === evData.id || r.eventId === subEventId) && r.status === 'CONFIRMED');
        setIsRegistered(!!myReg);
        setMyRegistration(myReg || null);
      }

      setLoading(false);
    } else {
      try {
        let evData: EventItem | null = null;

        // 1. Try finding directly by Document ID
        const docRef = getEventRef(DEFAULT_TENURE_ID, groupId, subEventId);
        const snap = await getDoc(docRef);
        if (snap.exists()) {
          evData = { id: snap.id, ...(snap.data() as any) } as EventItem;
        } else {
          // 2. If not found by doc ID, search by URL slug
          const slugQ = query(
            getEventsCollectionRef(DEFAULT_TENURE_ID, groupId),
            where('slug', '==', subEventId)
          );
          const slugSnap = await getDocs(slugQ);
          if (!slugSnap.empty) {
            evData = { id: slugSnap.docs[0].id, ...(slugSnap.docs[0].data() as any) } as EventItem;
          }
        }

        // 3. Not under this festival (an old link, or the event was moved):
        //    look through every event for the id or slug, and use where it lives.
        let tenureId = DEFAULT_TENURE_ID;
        let mainId = groupId;
        if (!evData) {
          const all = await getListableEventDocs(user?.role);
          const hit = all.find(
            (d) => d.ref.path.startsWith('tenures/') && (d.id === subEventId || d.get('slug') === subEventId)
          );
          if (hit) {
            mainId = hit.ref.parent.parent?.id ?? groupId;
            tenureId = hit.ref.parent.parent?.parent.parent?.id ?? DEFAULT_TENURE_ID;
            evData = { id: hit.id, ...(hit.data() as any), mainEventId: mainId, tenureId } as EventItem;
          }
        }

        setEvent(evData);

        if (user && evData) {
          const regsQ = query(
            getRegistrationsCollectionRef(tenureId, mainId, evData.id),
            where('userId', '==', user.uid),
            where('status', '==', 'CONFIRMED')
          );
          const regsSnap = await getDocs(regsQ);
          if (!regsSnap.empty) {
            setIsRegistered(true);
            setMyRegistration({ id: regsSnap.docs[0].id, ...regsSnap.docs[0].data() } as Registration);
          } else {
            setIsRegistered(false);
            setMyRegistration(null);
          }
        }
      } catch (err) {
        console.error('Error fetching event details:', err);
      } finally {
        setLoading(false);
      }
    }
  };

  const executeCancelRegistration = async () => {
    if (!user || !myRegistration) return;

    setIsCancelling(true);
    if (isMockMode) {
      mockStore.cancelRegistration(myRegistration.id, user.uid);
      setIsCancelling(false);
      setIsCancelModalOpen(false);
      toast.success('Registration cancelled', 'Your seat has been released.');
      fetchDetail();
    } else {
      try {
        const docRef = getRegistrationRef(
          myRegistration.tenureId || DEFAULT_TENURE_ID,
          myRegistration.mainEventId || DEFAULT_MAIN_EVENT_ID,
          myRegistration.eventId,
          myRegistration.subEventId,
          myRegistration.id
        );
        await updateDoc(docRef, { status: 'CANCELLED', updatedAt: new Date().toISOString() });

        const eventRef = getEventRef(
          myRegistration.tenureId || DEFAULT_TENURE_ID,
          myRegistration.mainEventId || DEFAULT_MAIN_EVENT_ID,
          myRegistration.eventId
        );
        await updateDoc(eventRef, { currentRegistrationCount: increment(-1) });

        setIsCancelling(false);
        setIsCancelModalOpen(false);
        toast.success('Registration cancelled', 'Your seat has been released.');
        fetchDetail();
      } catch (err) {
        console.error('Cancel registration error:', err);
        setIsCancelling(false);
        setIsCancelModalOpen(false);
        toast.error('Could not cancel', 'Please try again in a moment.');
      }
    }
  };

  const handleShare = async () => {
    if (!event) return;
    const shareData = {
      title: event.name,
      text: `Check out ${event.name} on the Kaziranga House portal`,
      url: window.location.href,
    };
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share(shareData);
      } catch {
        // cancelled or dismissed
      }
    } else {
      await navigator.clipboard.writeText(window.location.href);
      toast.success('Link copied', 'Paste it anywhere to share this event.');
    }
  };

  useEffect(() => {
    if (authLoading) return;
    fetchDetail();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subEventId, groupId, user, authLoading]);

  // Auto-open registration modal when team join params are present
  useEffect(() => {
    if (isTeamJoin && event && !loading && !isRegistered) {
      setIsRegisterModalOpen(true);
    }
  }, [isTeamJoin, event, loading, isRegistered]);

  if (loading || authLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-10">
        <div className="grid gap-8 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <Skeleton className="aspect-[16/10] w-full rounded-md md:aspect-[4/5]" />
          <div className="space-y-4 self-end">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        </div>
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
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

  const isDeadlinePassed = new Date() > new Date(event.registrationDeadline);
  const seatsLeft = event.maximumParticipants ? Math.max(0, event.maximumParticipants - (event.currentRegistrationCount || 0)) : null;
  const isFull = seatsLeft === 0;
  const canRegister = event.status === 'PUBLISHED' && !isDeadlinePassed && !isFull && !isRegistered;
  const seatsPct = event.maximumParticipants
    ? Math.min(100, ((event.currentRegistrationCount || 0) / event.maximumParticipants) * 100)
    : null;
  const closesSoon = !isDeadlinePassed && new Date(event.registrationDeadline).getTime() - Date.now() < 48 * 3600 * 1000;

  const venueHref =
    event.venueType !== 'TEXT' && event.venue
      ? event.venue.startsWith('http')
        ? event.venue
        : `https://${event.venue}`
      : null;

  const submissionTimings = Array.isArray(event.submissionTiming)
    ? event.submissionTiming
    : event.submissionTiming
      ? [event.submissionTiming]
      : [];
  const afterRegRequirements = (event.submissionRequirements || []).filter((r) => r.timing === 'AFTER_REGISTRATION');
  const poster = !posterFailed ? getOptimizedImageUrl(event.coverImageUrl) : null;
  const category = categoryText(event.category);

  const closedReason = isFull ? 'Every seat is taken' : isDeadlinePassed ? 'Registration has closed' : 'Registration is not open';

  const startsIn = relTime(event.startDateTime);
  const closesIn = relTime(event.registrationDeadline);
  const needsEntry = isRegistered && !!event.requireSubmission && !myRegistration?.submittedAt;
  const entryDue = afterRegRequirements[0]?.deadline || event.submissionDeadline;

  return (
    <div className="mx-auto max-w-6xl pb-24 lg:pb-10">
      <button
        onClick={() => router.push(`/dashboard/events/${groupId}`)}
        className="inline-flex min-h-10 items-center gap-1.5 text-caption font-semibold text-ink-muted transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        All activities
      </button>

      <div className="mt-3 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_22.5rem] lg:gap-10">
        {/* ─── What it is ─── */}
        <article className="min-w-0 space-y-8">
          <div className="aspect-[16/8] max-h-[22rem] w-full overflow-hidden rounded-2xl bg-surface-sunken">
            {poster ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={poster} alt="" className="h-full w-full object-cover" onError={() => setPosterFailed(true)} />
            ) : (
              <div className="relative h-full w-full overflow-hidden bg-[rgb(var(--marigold))]">
                <Burst className="absolute -inset-1/4 h-[150%] w-[150%] opacity-40" />
              </div>
            )}
          </div>

          <header className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <EventStatusBadge status={event.status} registrationDeadline={event.registrationDeadline} />
              {category && <span className="rounded-full bg-surface-sunken px-2.5 py-1 text-caption text-ink-muted">{category}</span>}
            </div>
            <h1 className="font-display text-[clamp(1.9rem,3.2vw,2.7rem)] leading-[1.1] text-ink [overflow-wrap:anywhere]">{event.name}</h1>
            <ul className="flex flex-wrap gap-x-6 gap-y-2.5 text-body text-ink-muted">
              <li className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-ink-faint" aria-hidden />
                {formatDate(event.startDateTime)}
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-ink-faint" aria-hidden />
                {venueHref ? (
                  <a href={venueHref} target="_blank" rel="noopener noreferrer" className="text-brand underline-offset-4 hover:underline">
                    Online
                  </a>
                ) : (
                  event.venue || 'Venue to be announced'
                )}
              </li>
              <li className="flex items-center gap-2">
                <Users className="h-4 w-4 text-ink-faint" aria-hidden />
                {formatText(event)}
              </li>
            </ul>
          </header>

          <ResultsPanel event={event} />

          <section aria-labelledby="about" className="space-y-3">
            <h2 id="about" className="text-title text-ink">About</h2>
            <SafeDescription
              html={event.description}
              className="prose prose-sm max-w-none break-words text-body leading-relaxed text-ink-muted dark:prose-invert
                prose-headings:font-display prose-headings:font-normal prose-headings:text-ink prose-a:text-brand prose-strong:text-ink"
            />
            {event.rulebookUrl && (
              <a
                href={event.rulebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 items-center gap-2 text-caption font-semibold text-brand hover:underline"
              >
                <FileText className="h-4 w-4" aria-hidden />
                Read the rulebook
                <ExternalLink className="h-3.5 w-3.5" aria-hidden />
              </a>
            )}
          </section>

          {event.hasGuests && event.guests && event.guests.length > 0 && (
            <section aria-labelledby="guests" className="space-y-3">
              <h2 id="guests" className="text-title text-ink">Guests</h2>
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {event.guests.map((guest, gIdx) => (
                  <li key={guest.id || gIdx} className="flex gap-3 rounded-xl border border-hairline bg-surface-raised p-4">
                    {guest.photoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={getOptimizedImageUrl(guest.photoUrl) || guest.photoUrl} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover" />
                    ) : (
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-soft font-display text-brand" aria-hidden>
                        {guest.name ? guest.name.charAt(0).toUpperCase() : '?'}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="font-semibold text-ink">{guest.name}</p>
                      {guest.designation && <p className="text-caption text-ink-muted">{guest.designation}</p>}
                      {guest.about && <p className="mt-1.5 text-caption leading-relaxed text-ink-muted">{guest.about}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </article>

        {/* ─── Taking part: always in view on a laptop ─── */}
        <aside className="lg:sticky lg:top-20" aria-label="Registration">
          <div className="space-y-5 rounded-2xl border border-hairline bg-surface-raised p-5">
            {isRegistered ? (
              <div className="space-y-3">
                <p className="flex items-center gap-2 text-title-sm text-signal-live">
                  <Check className="h-5 w-5" aria-hidden /> You&apos;re registered
                </p>
                {myRegistration?.teamName && (
                  <p className="text-caption text-ink-muted">
                    Team <span className="font-semibold text-ink">{myRegistration.teamName}</span>
                  </p>
                )}
                {/* What's left to do, in order. */}
                <ol className="space-y-2 text-caption">
                  <li className="flex items-center gap-2.5 text-ink">
                    <span className="grid h-5 w-5 place-items-center rounded-full bg-signal-live text-white">
                      <Check className="h-3 w-3" aria-hidden />
                    </span>
                    Registered
                  </li>
                  {event.requireSubmission && (
                    <li className={cn('flex items-center gap-2.5 text-ink', needsEntry && 'font-semibold')}>
                      <span className={cn('grid h-5 w-5 place-items-center rounded-full', needsEntry ? 'border-2 border-accent' : 'bg-signal-live text-white')}>
                        {!needsEntry && <Check className="h-3 w-3" aria-hidden />}
                      </span>
                      Send your entry{entryDue ? ` by ${formatDate(entryDue, false)}` : ''}
                    </li>
                  )}
                  <li className="flex items-center gap-2.5 text-ink-muted">
                    <span className="h-5 w-5 rounded-full border-2 border-hairline-strong" />
                    Take part {startsIn || formatDate(event.startDateTime, false)}
                  </li>
                </ol>
              </div>
            ) : canRegister ? (
              <div className="space-y-1">
                <p className="text-title-sm text-ink">Registration is open</p>
                <p className={cn('text-caption', closesSoon ? 'font-semibold text-accent' : 'text-ink-muted')}>
                  Closes {closesIn || formatDate(event.registrationDeadline)}
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                <p className="text-title-sm text-ink">{closedReason}</p>
                <p className="text-caption text-ink-muted">New activities open on the Events page every week.</p>
              </div>
            )}

            {seatsPct !== null && !isRegistered && (
              <div>
                <div className="flex items-baseline justify-between text-caption">
                  <span className="text-ink-muted">Seats</span>
                  <span className="font-semibold text-ink nums">{isFull ? 'Full' : `${seatsLeft} of ${event.maximumParticipants} left`}</span>
                </div>
                <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-surface-sunken" aria-hidden>
                  <span
                    className={cn('block h-full origin-left rounded-full', isFull ? 'bg-signal-danger' : 'bg-brand')}
                    style={{ transform: `scaleX(${(seatsPct ?? 0) / 100})` }}
                  />
                </span>
              </div>
            )}

            {/* The one thing to do next. */}
            {canRegister && (
              <Button size="lg" variant="accent" fullWidth onClick={() => setIsRegisterModalOpen(true)}>
                Register
              </Button>
            )}
            {needsEntry && (
              <Button size="lg" variant="accent" fullWidth leftIcon={<UploadCloud className="h-4 w-4" />} onClick={() => setIsSubmissionModalOpen(true)}>
                Send your entry
              </Button>
            )}
            {isRegistered && (
              <div className="flex gap-2">
                {event.requireSubmission && !needsEntry && (
                  <Button variant="secondary" size="sm" fullWidth onClick={() => setIsSubmissionModalOpen(true)}>
                    Update entry
                  </Button>
                )}
                <Button variant="secondary" size="sm" fullWidth onClick={() => setIsRegisterModalOpen(true)}>
                  Edit details
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  fullWidth
                  onClick={() => setIsCancelModalOpen(true)}
                  className="text-signal-danger hover:bg-signal-danger/10 hover:text-signal-danger"
                >
                  Cancel
                </Button>
              </div>
            )}
            {canRegister && event.requireSubmission && (
              <p className="text-caption text-ink-muted">
                {submissionTimings.includes('DURING_REGISTRATION') ? 'You add your entry while registering.' : 'You send your entry after registering.'}
              </p>
            )}

            <div className="flex items-center gap-1 border-t border-hairline pt-3">
              <Button variant="ghost" size="sm" leftIcon={<Share2 className="h-4 w-4" />} onClick={handleShare}>
                Share
              </Button>
              <div className="relative">
                <Button
                  variant="ghost"
                  size="sm"
                  leftIcon={<CalendarPlus className="h-4 w-4" />}
                  aria-expanded={showCalendarMenu}
                  onClick={() => setShowCalendarMenu((prev) => !prev)}
                >
                  Add to calendar
                </Button>
                {showCalendarMenu && (
                  <div className="absolute bottom-full left-0 z-30 mb-2 w-52 rounded-xl border border-hairline bg-surface-overlay p-1.5 shadow-e-3">
                    <a
                      href={generateGoogleCalendarUrl(event)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setShowCalendarMenu(false)}
                      className="flex min-h-10 items-center rounded-lg px-3 text-caption font-semibold text-ink hover:bg-surface-sunken"
                    >
                      Google Calendar
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setShowCalendarMenu(false);
                        downloadIcsFile(event);
                      }}
                      className="flex min-h-10 w-full items-center rounded-lg px-3 text-left text-caption font-semibold text-ink hover:bg-surface-sunken"
                    >
                      Apple or Outlook (.ics)
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* ─── Phones: the next action in reach of the thumb, above the tab bar ─── */}
      {(canRegister || needsEntry) && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] z-30 px-3 md:bottom-4 lg:hidden">
          <div className="kz-island pointer-events-auto mx-auto flex max-w-[26rem] items-center gap-3 rounded-[16px] py-2 pl-4 pr-2">
            <p className={cn('min-w-0 flex-1 truncate text-caption', closesSoon && !needsEntry ? 'font-semibold text-accent' : 'text-ink-muted')}>
              {needsEntry ? `Entry due ${entryDue ? formatDate(entryDue, false) : 'soon'}` : `Closes ${closesIn || formatDate(event.registrationDeadline, false)}`}
            </p>
            <Button variant="accent" onClick={() => (needsEntry ? setIsSubmissionModalOpen(true) : setIsRegisterModalOpen(true))}>
              {needsEntry ? 'Send entry' : 'Register'}
            </Button>
          </div>
        </div>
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
            toast.success("You're registered", `See it any time under My registrations.`);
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

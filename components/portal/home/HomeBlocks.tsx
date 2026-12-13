'use client';

// The home page's building blocks. Each one answers a single question for the
// person looking at it: what's next for me, where can I go, what needs my
// attention, what's happening in the house.

import React from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, CalendarCheck, CalendarClock, CalendarPlus, ClipboardList, Crown, FileText, LayoutDashboard, MapPin, Megaphone, Ticket, UserRound, Users, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { canManageRoles, canOrganiseEvents, canUsePortalAdmin } from '@/lib/portal/permissions';
import { DEFAULT_MAIN_EVENT_ID } from '@/lib/portal/firebase/paths';
import type { EventItem, UserRole } from '@/types/portal';
import type { Announcement } from '@/lib/portal/announcements';
import { isSafeLink } from '@/lib/portal/announcements';
import { communityBySlug } from '@/lib/communities';
import { formatDateWith } from '@/lib/portal/utils/safeDate';

export const eventHref = (e: Pick<EventItem, 'id' | 'slug' | 'mainEventId'>) =>
  `/dashboard/events/${e.mainEventId || DEFAULT_MAIN_EVENT_ID}/subevents/${e.slug || e.id}`;

const dayFmt = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
const timeFmt = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' });

/** "Today", "Tomorrow", "In 5 days" — or the date once it is more than a week out. */
export function whenLabel(iso: string, now = Date.now()): string {
  const t = new Date(iso).getTime();
  if (!Number.isFinite(t)) return '';
  const days = Math.floor((new Date(iso).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / 86400000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days > 1 && days <= 7) return `In ${days} days`;
  return dayFmt.format(new Date(t));
}

/** A section's heading row: a title and, optionally, one link on the right. */
export const BlockHeader: React.FC<{ title: string; href?: string; linkLabel?: string }> = ({
  title,
  href,
  linkLabel = 'See all',
}) => (
  <div className="flex items-center justify-between gap-3 mb-3">
    <h2 className="font-display font-bold text-[1.0625rem] text-ink">{title}</h2>
    {href && (
      <Link
        href={href}
        className="inline-flex items-center gap-1 text-[0.8125rem] font-semibold text-brand hover:underline underline-offset-4"
      >
        {linkLabel}
        <ArrowRight className="w-3.5 h-3.5" aria-hidden />
      </Link>
    )}
  </div>
);

// ─── Next up ────────────────────────────────────────────────────────────────

export const NextUp: React.FC<{
  next: EventItem | null;
  openCount: number;
  loading: boolean;
}> = ({ next, openCount, loading }) => (
  <section
    aria-label="Next up"
    className="h-full rounded-[16px] bg-surface-raised border border-hairline shadow-e-1 p-5 flex flex-col"
  >
    <p className="text-[0.8125rem] font-semibold text-ink-muted flex items-center gap-1.5">
      <CalendarClock className="w-4 h-4" aria-hidden /> Next up
    </p>

    {loading ? (
      <div className="mt-4 space-y-2.5" aria-hidden>
        <div className="h-5 w-3/4 rounded bg-surface-sunken animate-pulse" />
        <div className="h-4 w-1/2 rounded bg-surface-sunken animate-pulse" />
      </div>
    ) : next ? (
      <>
        <p className="mt-3 font-display font-extrabold text-[1.375rem] leading-tight text-ink clamp-2">{next.name}</p>
        <p className="mt-1.5 text-[0.875rem] text-ink-muted">
          <span className="font-semibold text-ink">{whenLabel(next.startDateTime)}</span>
          {' · '}
          {formatDateWith(timeFmt, next.startDateTime)}
        </p>
        {next.venue && (
          <p className="mt-1 text-[0.8125rem] text-ink-muted truncate flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden />
            {/^https?:\/\//.test(next.venue) ? 'Online' : next.venue}
          </p>
        )}
        <Link
          href={eventHref(next)}
          className="mt-auto pt-4 inline-flex items-center gap-1.5 text-[0.875rem] font-semibold text-brand hover:underline underline-offset-4"
        >
          Event details <ArrowRight className="w-4 h-4" aria-hidden />
        </Link>
      </>
    ) : (
      <>
        <p className="mt-3 font-display font-bold text-[1.125rem] text-ink">Nothing booked yet</p>
        <p className="mt-1 text-[0.875rem] text-ink-muted">
          {openCount > 0
            ? `${openCount} ${openCount === 1 ? 'event is' : 'events are'} open for registration.`
            : 'No events are open right now.'}
        </p>
        <Link
          href="/dashboard/events"
          className="mt-auto pt-4 inline-flex items-center gap-1.5 text-[0.875rem] font-semibold text-brand hover:underline underline-offset-4"
        >
          Browse events <ArrowRight className="w-4 h-4" aria-hidden />
        </Link>
      </>
    )}
  </section>
);

// ─── Announcements ──────────────────────────────────────────────────────────

const audienceOf = (a: Announcement) =>
  a.audience === 'COMMUNITY'
    ? communityBySlug(a.communitySlug || '')?.name
    : a.audience === 'REGION'
      ? a.region
      : null;

export const Announcements: React.FC<{ items: Announcement[]; manageHref?: string }> = ({ items, manageHref }) => (
  <section aria-label="Announcements" id="announcements">
    <BlockHeader title="Announcements" href={manageHref} linkLabel="Post" />
    <ul className="rounded-[16px] bg-surface-raised border border-hairline shadow-e-1 divide-y divide-hairline">
      {items.map((n) => {
        const body = (
          <div className="flex items-start gap-3 p-4">
            <span className="mt-0.5 grid place-items-center w-8 h-8 rounded-lg bg-brand/10 text-brand shrink-0">
              <Megaphone className="w-4 h-4" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[0.875rem] font-semibold text-ink">
                {n.title}
                {audienceOf(n) && <span className="ml-2 text-[0.75rem] font-medium text-ink-faint">{audienceOf(n)}</span>}
              </p>
              <p className="text-[0.8125rem] text-ink-muted clamp-3 whitespace-pre-line">{n.body}</p>
            </div>
            <time className="text-[0.75rem] text-ink-faint shrink-0 nums" dateTime={n.createdAt}>
              {whenAgo(n.createdAt)}
            </time>
          </div>
        );
        return (
          <li key={n.id}>
            {n.linkUrl && isSafeLink(n.linkUrl) ? (
              <Link href={n.linkUrl} className="block hover:bg-surface-sunken/50 transition-colors">
                {body}
              </Link>
            ) : (
              body
            )}
          </li>
        );
      })}
    </ul>
  </section>
);

function whenAgo(iso: string): string {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (!Number.isFinite(mins)) return '';
  if (mins < 60) return `${Math.max(mins, 1)}m`;
  if (mins < 1440) return `${Math.round(mins / 60)}h`;
  return `${Math.round(mins / 1440)}d`;
}

// ─── Meetups ────────────────────────────────────────────────────────────────

export interface MeetupCardData {
  key: string;
  venue: string;
  date: string;
  time: number;
  poster?: string;
  instagram?: string;
}

/** "1/9/2025" (day/month/year, as the sheet writes it) to a timestamp. */
export function parseSheetDate(s: string): number | null {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec((s || '').trim());
  if (!m) return null;
  const t = Date.UTC(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  return Number.isFinite(t) ? t : null;
}

export const Meetups: React.FC<{ title: string; items: MeetupCardData[] }> = ({ title, items }) => (
  <section aria-label={title}>
    <BlockHeader title={title} href="/meetups" />
    <ul className="flex lg:grid lg:grid-cols-3 gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory -mx-1 px-1 pb-1">
      {items.map((m) => (
        <li key={m.key} className="snap-start shrink-0 w-[78%] sm:w-[46%] lg:w-auto">
          <a
            href={m.instagram || '/meetups'}
            target={m.instagram ? '_blank' : undefined}
            rel={m.instagram ? 'noopener noreferrer' : undefined}
            className="flex items-center gap-3 p-3 rounded-[16px] bg-surface-raised border border-hairline shadow-e-1 hover:border-hairline-strong transition-colors"
          >
            {m.poster ? (
              <img src={m.poster} alt="" loading="lazy" className="w-14 h-14 rounded-xl object-cover shrink-0 bg-surface-sunken" />
            ) : (
              <span className="grid place-items-center w-14 h-14 rounded-xl bg-surface-sunken text-ink-muted shrink-0">
                <MapPin className="w-5 h-5" aria-hidden />
              </span>
            )}
            <div className="min-w-0">
              <p className="text-[0.9375rem] font-semibold text-ink truncate">{m.venue}</p>
              <p className="text-[0.8125rem] text-ink-muted">{formatDateWith(dayFmt, m.time)}</p>
            </div>
          </a>
        </li>
      ))}
    </ul>
  </section>
);

// ─── Where things are ───────────────────────────────────────────────────────

const GUIDE_KEY = 'kz-guide-dismissed';

/**
 * A short map of the portal for people who run things, shown on Home until
 * they close it. Only the hubs this role can open are listed.
 */
export const WhereThingsAre: React.FC<{ role: UserRole | undefined }> = ({ role }) => {
  const [hidden, setHidden] = React.useState(true);
  React.useEffect(() => {
    try {
      setHidden(localStorage.getItem(GUIDE_KEY) === '1');
    } catch {
      setHidden(false);
    }
  }, []);
  if (hidden || !canOrganiseEvents(role)) return null;

  const close = () => {
    setHidden(true);
    try {
      localStorage.setItem(GUIDE_KEY, '1');
    } catch {}
  };

  // The super admin's five places (navConfig's SUPER_ADMIN_HUBS); everyone
  // else who organises has Organise.
  const rows = canManageRoles(role)
    ? [
        { title: 'Events', href: '/admin/events', line: 'Create events, see sign-ups and the numbers.' },
        { title: 'Announcements', href: '/admin/announcements', line: 'Post to members, run the website bar and edit community pages.' },
        { title: 'People', href: '/super-admin/dashboard', line: 'Add members, change roles, keep the access list and contributors, and check the activity log.' },
        { title: 'Website and Study zone', href: '/admin/content/council_members', line: 'Edit what the public site shows.' },
      ]
    : [
        {
          title: 'Organise',
          href: '/admin/events',
          line: canUsePortalAdmin(role)
            ? 'Create events, see sign-ups, post announcements, edit community pages, and see insights.'
            : 'Create your community’s events, see who signed up, post announcements and edit your community page.',
        },
      ];

  return (
    <section aria-label="Where things are" className="relative rounded-[16px] border border-brand/25 bg-brand/[0.06] p-5">
      <button
        type="button"
        onClick={close}
        className="absolute right-3 top-3 rounded-lg px-2 py-1 text-[0.8125rem] font-semibold text-ink-muted hover:bg-surface-sunken hover:text-ink"
      >
        Got it
      </button>
      <h2 className="pr-16 text-[1rem] font-semibold text-ink">Where things are</h2>
      <ul className="mt-3 space-y-2.5">
        {rows.map((r) => (
          <li key={r.title} className="text-[0.9375rem] text-ink-muted">
            <Link href={r.href} className="font-semibold text-ink underline-offset-4 hover:underline">
              {r.title}
            </Link>{' '}
            — {r.line}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[0.8125rem] text-ink-faint">Each one opens with its own tabs along the top.</p>
    </section>
  );
};

'use client';

/**
 * Notification stack, Kaziranga-post edition.
 *
 * Every notice is an inland-letter / telegram chit: a gamosa weave down the
 * left edge, a perforated tone stamp, an
 * Akasha label line ("DONE · KAZIRANGA POST") and the message in Mukta.
 *
 * Exports
 *  - NoticeChit             one chit (presentational)
 *  - NotificationStack      the toast viewport used by <ToastProvider>
 *  - NotificationStackCard  an in-page stack (dashboard, any panel)
 *  - NotificationStackPopover  the bell's stack: floating chits, no panel chrome
 *  - toneForNotificationType   NotificationItem['type'] -> FxTone
 *
 * Behaviour comes from SwipeStack (newest in front, two peeking, fan out on
 * hover / focus, swipe or flick sideways to dismiss, Delete key dismisses).
 * Floating things get the soft warm shadow, never the offset-print one.
 */

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X as XIcon } from 'lucide-react';
import { CheckCheck } from '@/components/icons/animated/check-check';
import { ArrowRight } from '@/components/icons/animated/arrow-right';
import { cn } from '@/lib/utils';
import type { NotificationItem } from '@/types/portal';
import { SwipeStack, type SwipeStackRenderState } from './SwipeStack';
import { BODY, DISPLAY, SIGN, SOFT_SHADOW, TONE, ToneStamp, type FxTone } from './shared';
import { JaaliOverlay, RangoliMedallion, WeaveBand } from './ornament';
import { Japi } from '@/components/portal/patterns/SpotMotifs';

/* ─── Types ──────────────────────────────────────────────────────────── */

export interface StackNotice {
  id: string;
  title: string;
  description?: ReactNode;
  tone?: FxTone;
  /** Overrides the Akasha label word (defaults to the tone word). */
  label?: string;
  /** ISO string, Date or a ready label ("now"). */
  time?: string | Date;
  unread?: boolean;
  /** Extra controls under the message (links, accept / decline...). */
  actions?: ReactNode;
}

export function toneForNotificationType(type: NotificationItem['type']): FxTone {
  switch (type) {
    case 'SUCCESS':
      return 'success';
    case 'WARNING':
      return 'warning';
    default:
      return 'info';
  }
}

const TYPE_LABEL: Record<NotificationItem['type'], string> = {
  INFO: 'Notice',
  SUCCESS: 'Good news',
  WARNING: 'Heads up',
  EVENT: 'Event',
  ROLE_CHANGE: 'Role change',
  TEAM_INVITE: 'Team invite',
};

export function relativeTime(time?: string | Date): string | undefined {
  if (!time) return undefined;
  const d = typeof time === 'string' ? new Date(time) : time;
  if (Number.isNaN(d.getTime())) return typeof time === 'string' ? time : undefined;
  const s = Math.round((Date.now() - d.getTime()) / 1000);
  if (s < 45) return 'now';
  if (s < 3600) return `${Math.round(s / 60)}m`;
  if (s < 86400) return `${Math.round(s / 3600)}h`;
  if (s < 86400 * 7) return `${Math.round(s / 86400)}d`;
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

/* ─── The chit ───────────────────────────────────────────────────────── */

export interface NoticeChitProps {
  notice: StackNotice;
  /** Peeking behind the front chit: hide the content. */
  muted?: boolean;
  /** Controls inside are tabbable. */
  tabbable?: boolean;
  /** Play the stamp icon. */
  playIcon?: boolean;
  /** Show the close (x) button; called when pressed. */
  onClose?: () => void;
  closeLabel?: string;
  className?: string;
}

export function NoticeChit({
  notice,
  muted = false,
  tabbable = true,
  playIcon = false,
  onClose,
  closeLabel = 'Dismiss',
  className,
}: NoticeChitProps) {
  const tone = notice.tone ?? 'info';
  const t = TONE[tone];
  const when = relativeTime(notice.time);
  return (
    <div
      className={cn(
        'relative flex overflow-hidden rounded-[6px] border border-hairline bg-surface-raised text-ink',
        className
      )}
      style={{ boxShadow: SOFT_SHADOW }}
    >
      <WeaveBand kind="gamosa" vertical thickness={9} />
      <div
        className={cn(
          'relative flex min-w-0 flex-1 items-start gap-3.5 py-3 pl-3 pr-10 transition-opacity duration-200',
          muted && 'opacity-0'
        )}
        aria-hidden={muted || undefined}
      >
        {/* lattice watermark on the right, like the printed back of an inland letter */}
        <JaaliOverlay className="left-auto w-28 text-ink" opacity={0.06} size={44} />
        <span className="relative mt-0.5 mr-3 shrink-0">
          <ToneStamp tone={tone} size={36} animate={playIcon} />
        </span>
        <div className="relative min-w-0 flex-1">
          <p className={cn(SIGN, 'flex items-center gap-1.5 text-[0.62rem] leading-none text-ink-muted')}>
            <span
              className="dark:[filter:brightness(1.7)_saturate(0.9)]"
              style={{ color: tone === 'warning' ? 'var(--kz-brass, #9c5d14)' : t.bg }}
            >
              {notice.label ?? t.word}
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate">Kaziranga post</span>
            {when && <span className="ml-auto shrink-0 pl-1 tabular-nums">{when}</span>}
          </p>
          <p className={cn(BODY, 'mt-1.5 text-[0.9rem] font-semibold leading-snug text-ink')}>{notice.title}</p>
          {notice.description && (
            <div className={cn(BODY, 'mt-0.5 line-clamp-3 text-[0.8rem] leading-snug text-ink-muted')}>
              {notice.description}
            </div>
          )}
          {notice.actions && <div className="mt-2 flex flex-wrap items-center gap-2">{notice.actions}</div>}
        </div>
        {notice.unread && (
          <span
            className="absolute right-3 bottom-3 h-2.5 w-2.5 rounded-full"
            style={{ background: 'var(--kz-red, #c8102e)', boxShadow: 'inset -1px -1px 0 rgb(0 0 0 / 0.25)' }}
            aria-label="Unread"
            role="img"
          />
        )}
      </div>
      {onClose && !muted && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          tabIndex={tabbable ? 0 : -1}
          aria-label={closeLabel}
          className="absolute right-1 top-1 grid h-9 w-9 place-items-center rounded-full text-ink-faint transition-colors hover:bg-surface-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand))]"
        >
          <XIcon className="h-4 w-4" aria-hidden />
        </button>
      )}
    </div>
  );
}

/* ─── Toast viewport ─────────────────────────────────────────────────── */

export interface NotificationStackProps {
  notices: StackNotice[];
  onDismiss: (id: string) => void;
  /** True while hovered / focused / dragged: pause timers. */
  onActiveChange?: (active: boolean) => void;
  anchor?: 'top' | 'bottom';
  className?: string;
  label?: string;
}

/** The toast viewport: chits stacked newest-first, dismissable. */
export function NotificationStack({
  notices,
  onDismiss,
  onActiveChange,
  anchor = 'top',
  className,
  label = 'Notifications',
}: NotificationStackProps) {
  const render = useCallback(
    (n: StackNotice, s: SwipeStackRenderState) => (
      <NoticeChit
        notice={n}
        muted={s.muted}
        tabbable={s.tabbable}
        playIcon={s.depth === 0}
        onClose={s.dismiss}
        closeLabel="Dismiss notification"
      />
    ),
    []
  );
  return (
    <SwipeStack
      items={notices}
      renderItem={render}
      getLabel={(n) => `${TONE[n.tone ?? 'info'].word}: ${n.title}`}
      onDismiss={onDismiss}
      onActiveChange={onActiveChange}
      anchor={anchor}
      label={label}
      className={className}
    />
  );
}

/* ─── In-page stack ──────────────────────────────────────────────────── */

export interface NotificationStackCardProps {
  items: StackNotice[];
  onDismiss?: (id: string) => void;
  onOpen?: (item: StackNotice) => void;
  /** Force the fanned-out list. */
  expanded?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  /** Rendered under the empty chit (e.g. a "See all" link). */
  emptyFooter?: ReactNode;
  className?: string;
  label?: string;
}

/** A single ornamental chit for the empty state. */
export function CaughtUpChit({
  title = 'All caught up',
  description = 'No new letters from the house. We will ring the bell when there is news.',
  footer,
  className,
}: {
  title?: string;
  description?: string;
  footer?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn('relative flex overflow-hidden rounded-[6px] border border-hairline bg-surface-raised text-ink', className)}
      style={{ boxShadow: SOFT_SHADOW }}
    >
      <WeaveBand kind="gamosa" vertical thickness={9} />
      <div className="relative flex flex-1 items-center gap-4 p-4">
        <JaaliOverlay dots className="text-ink" opacity={0.08} size={56} />
        <span className="relative grid h-[64px] w-[64px] shrink-0 place-items-center">
          <RangoliMedallion size={64} petals={10} mono className="absolute inset-0 text-[var(--kz-marigold,#f6b51e)] opacity-60" />
          <Japi size={46} className="relative" />
        </span>
        <div className="relative min-w-0">
          <p className={cn(SIGN, 'text-[0.62rem] text-[var(--kz-green,#0f5e48)] dark:text-[var(--kz-marigold,#f6b51e)]')}>
            No dues · Kaziranga post
          </p>
          <p className={cn(DISPLAY, 'mt-1 text-[1.15rem] leading-tight text-ink')}>{title}</p>
          <p className={cn(BODY, 'mt-0.5 text-[0.8rem] leading-snug text-ink-muted')}>{description}</p>
          {footer && <div className="mt-2">{footer}</div>}
        </div>
      </div>
    </div>
  );
}

/** An in-page notification stack for the dashboard or any panel. */
export function NotificationStackCard({
  items,
  onDismiss,
  onOpen,
  expanded,
  emptyTitle,
  emptyDescription,
  emptyFooter,
  className,
  label = 'Notifications',
}: NotificationStackCardProps) {
  const render = useCallback(
    (n: StackNotice, s: SwipeStackRenderState) => (
      <NoticeChit
        notice={n}
        muted={s.muted}
        tabbable={s.tabbable}
        onClose={onDismiss ? s.dismiss : undefined}
        closeLabel="Mark as read"
      />
    ),
    [onDismiss]
  );
  if (items.length === 0) {
    return <CaughtUpChit title={emptyTitle} description={emptyDescription} footer={emptyFooter} className={className} />;
  }
  return (
    <SwipeStack
      items={items}
      renderItem={render}
      getLabel={(n) => `${n.label ?? TONE[n.tone ?? 'info'].word}: ${n.title}`}
      onDismiss={onDismiss}
      onItemClick={onOpen}
      expanded={expanded}
      anchor="top"
      label={label}
      className={className}
    />
  );
}

/* ─── Bell popover ───────────────────────────────────────────────────── */

export function noticeFromNotification(n: NotificationItem): StackNotice {
  return {
    id: n.id,
    title: n.title,
    description: n.message,
    tone: toneForNotificationType(n.type),
    label: TYPE_LABEL[n.type] ?? 'Notice',
    time: n.createdAt,
    unread: !n.read,
  };
}

export interface NotificationStackPopoverProps {
  notifications: NotificationItem[];
  open: boolean;
  onClose: () => void;
  /** Swiped / keyed away: mark it read. */
  onDismiss: (id: string) => void;
  /** Card clicked: open its link and mark it read. The popover closes itself when the item has a linkUrl. */
  onOpen: (item: NotificationItem) => void;
  onMarkAllRead?: () => void;
  onSeeAll?: () => void;
  /** The bell button: clicks on it don't count as "outside", and focus returns to it on close. */
  anchorRef?: RefObject<HTMLElement | null>;
  /** 'unread' (default) shows only unread letters; 'all' shows everything not dismissed here. */
  show?: 'unread' | 'all';
  /** Most cards to keep in the stack. */
  max?: number;
  /** Extra controls per card (e.g. accept / decline for TEAM_INVITE). */
  renderActions?: (item: NotificationItem) => ReactNode;
  /** Positioning classes. Default: under the bell, right-aligned. */
  className?: string;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * The bell's popover: the chits float under the bell with no panel around
 * them. Newest in front, two peeking; hover or focus fans them out; swipe
 * sideways marks read; click opens. A "See all" chip and "Mark all read" sit
 * under the stack. Escape and outside click close it; focus stays inside.
 *
 * Place it inside a `relative` wrapper around the bell button.
 */
export function NotificationStackPopover({
  notifications,
  open,
  onClose,
  onDismiss,
  onOpen,
  onMarkAllRead,
  onSeeAll,
  anchorRef,
  show = 'unread',
  max = 8,
  renderActions,
  className,
}: NotificationStackPopoverProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [hidden, setHidden] = useState<Set<string>>(() => new Set());
  const restoreTo = useRef<HTMLElement | null>(null);

  // Forget local dismissals once the parent has caught up (or the popover closes).
  useEffect(() => {
    if (!open) setHidden(new Set());
  }, [open]);

  const byId = useMemo(() => new Map(notifications.map((n) => [n.id, n])), [notifications]);

  const items = useMemo(() => {
    const list = notifications
      .filter((n) => !hidden.has(n.id) && (show === 'all' || !n.read))
      .sort((a, b) => (b.createdAt > a.createdAt ? 1 : b.createdAt < a.createdAt ? -1 : 0))
      .slice(0, max);
    return list.map((n) => {
      const notice = noticeFromNotification(n);
      const extra = renderActions?.(n);
      return extra ? { ...notice, actions: extra } : notice;
    });
  }, [notifications, hidden, show, max, renderActions]);

  const unreadCount = notifications.filter((n) => !n.read && !hidden.has(n.id)).length;

  /* Escape, outside click */
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (rootRef.current?.contains(target)) return;
      if (anchorRef?.current?.contains(target)) return;
      onClose();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [open, onClose, anchorRef]);

  /* Focus in on open, back to the bell on close */
  const wasOpen = useRef(false);
  useEffect(() => {
    if (open) {
      wasOpen.current = true;
      restoreTo.current = (document.activeElement as HTMLElement | null) ?? null;
      // Focus the popover itself (not a card), so the stack opens collapsed —
      // two letters peeking — and fans out only when hovered or tabbed into.
      const id = window.setTimeout(() => rootRef.current?.focus({ preventScroll: true }), 30);
      return () => window.clearTimeout(id);
    }
    if (wasOpen.current) {
      wasOpen.current = false;
      const active = document.activeElement;
      const lost = !active || active === document.body || !!rootRef.current?.contains(active);
      const back = anchorRef?.current ?? restoreTo.current;
      if (lost && back) back.focus?.({ preventScroll: true });
    }
    return undefined;
  }, [open, anchorRef]);

  /* Keep Tab inside */
  const trapTab = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Tab' || !rootRef.current) return;
    const nodes = Array.from(rootRef.current.querySelectorAll<HTMLElement>('article, ' + FOCUSABLE)).filter(
      (n) => n.tabIndex >= 0 && !n.closest('[aria-hidden="true"]')
    );
    if (nodes.length === 0) return;
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === rootRef.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const dismiss = (id: string) => {
    setHidden((prev) => new Set(prev).add(id));
    onDismiss(id);
  };

  const openItem = (notice: StackNotice) => {
    const item = byId.get(notice.id);
    if (!item) return;
    onOpen(item);
    if (item.linkUrl) onClose();
  };

  const chip = cn(
    SIGN,
    'inline-flex min-h-9 items-center gap-1.5 rounded-full border border-hairline bg-surface-raised px-3.5 text-[0.68rem] text-ink transition-colors hover:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--brand))]'
  );

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={rootRef}
          role="dialog"
          aria-modal="false"
          aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
          tabIndex={-1}
          onKeyDown={trapTab}
          initial={{ opacity: 0, y: -8, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.98 }}
          transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
          style={{ transformOrigin: 'top right' }}
          className={cn(
            'absolute right-0 top-full z-50 mt-3 w-[min(23rem,calc(100vw-1.5rem))] outline-none',
            className
          )}
        >
          {/* a small brass hook, tying the stack to the bell */}
          <span
            aria-hidden="true"
            className="absolute -top-2.5 right-4 h-3 w-[2px] rounded-full bg-[var(--kz-brass,#9c5d14)]"
          />
          {items.length === 0 ? (
            <CaughtUpChit />
          ) : (
            <NotificationStackCard items={items} onDismiss={dismiss} onOpen={openItem} label="Unread notifications" />
          )}

          <div className="mt-3 flex items-center justify-end gap-2">
            {items.length > 0 && onMarkAllRead && (
              <button
                type="button"
                className={chip}
                onClick={() => {
                  setHidden(new Set(items.map((i) => i.id)));
                  onMarkAllRead();
                }}
              >
                <CheckCheck size={14} animateOnHover aria-hidden /> Mark all read
              </button>
            )}
            {onSeeAll && (
              <button
                type="button"
                className={cn(chip, 'border-transparent text-white')}
                style={{ background: 'var(--kz-red, #c8102e)' }}
                onClick={() => {
                  onSeeAll();
                  onClose();
                }}
              >
                See all <ArrowRight size={14} animateOnHover aria-hidden />
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

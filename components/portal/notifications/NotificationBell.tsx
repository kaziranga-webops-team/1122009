'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { BellOff } from 'lucide-react';
import { useNotifications } from '@/context/NotificationContext';
import { BellButton } from '@/components/portal/fx/BellButton';
import { Sheet } from '@/components/portal/layout/Sheet';
import type { NotificationItem } from '@/types/portal';
import { NotificationRow } from './NotificationRow';

/** A glance, not an archive: the rest is on the notifications page. */
const SHOWN = 3;

/**
 * With a mouse the panel is open while the pointer is over the bell or the
 * panel: leaving closes it (after a short grace, so crossing the gap between
 * them doesn't). Touch has no hover, so there it closes on a tap outside or
 * after a few seconds without a touch.
 */
const LEAVE_GRACE_MS = 250;
const TOUCH_IDLE_MS = 4000;

function usePhone(): boolean {
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const on = () => setPhone(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return phone;
}

/** The list both the phone sheet and the desktop panel show. */
function Panel({
  items,
  unread,
  onOpen,
  onMarkAll,
  onClose,
  showTitle,
}: {
  items: NotificationItem[];
  unread: number;
  onOpen: (n: NotificationItem) => void;
  onMarkAll: () => void;
  onClose: () => void;
  showTitle: boolean;
}) {
  return (
    <div className="flex min-h-0 flex-col">
      <div className="flex items-center justify-between gap-3 px-2 pb-1">
        {showTitle ? <h2 className="font-display text-[1.125rem] text-ink">Notifications</h2> : <span className="text-[0.8125rem] text-ink-muted nums">{unread ? `${unread} unread` : 'All read'}</span>}
        {unread > 0 && (
          <button type="button" onClick={onMarkAll} className="h-11 rounded-[8px] px-2 text-[0.8125rem] font-semibold text-brand hover:bg-surface-sunken">
            Mark all as read
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
          <span className="grid h-11 w-11 place-items-center rounded-[12px] bg-surface-sunken text-ink-faint">
            <BellOff className="h-5 w-5" aria-hidden />
          </span>
          <p className="text-[0.9375rem] font-semibold text-ink">You&rsquo;re all caught up</p>
          <p className="text-[0.8125rem] text-ink-muted">News about your events and the house shows up here.</p>
        </div>
      ) : (
        <ul className="divide-y divide-hairline">
          {items.slice(0, SHOWN).map((n) => (
            <li key={n.id}>
              <NotificationRow item={n} onOpen={onOpen} />
            </li>
          ))}
        </ul>
      )}

      <Link
        href="/dashboard/notifications"
        onClick={onClose}
        className="mt-1 flex h-11 items-center justify-center rounded-[8px] text-[0.875rem] font-semibold text-brand hover:bg-surface-sunken"
      >
        See all notifications
      </Link>
    </div>
  );
}

/**
 * The bell, top right where people look for it (Jakob's law). Phones: a
 * bottom sheet, the same as the Organise sheet. Wider screens: a panel under
 * the bell. Both are a plain list, newest first; opening one marks it read
 * and goes where it points. Toasts keep using the notification stack.
 */
export const NotificationBell: React.FC = () => {
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const pathname = usePathname();
  const phone = usePhone();
  const reduce = useReducedMotion();

  useEffect(() => setOpen(false), [pathname]);

  // Mouse: open while hovered, closed once the pointer leaves. Touch (and
  // keyboard): closes after a few seconds without being touched.
  const [hovering, setHovering] = useState(false);
  const [viaMouse, setViaMouse] = useState(false);
  const [activity, setActivity] = useState(0);
  const touched = () => setActivity((a) => a + 1);
  useEffect(() => {
    if (!open || hovering) return;
    const t = window.setTimeout(() => setOpen(false), viaMouse ? LEAVE_GRACE_MS : TOUCH_IDLE_MS);
    return () => window.clearTimeout(t);
  }, [open, hovering, viaMouse, activity]);
  useEffect(() => {
    if (!open) setHovering(false);
  }, [open]);
  const activityProps = {
    onPointerDown: touched,
    onScrollCapture: touched,
    onKeyDown: touched,
    onFocusCapture: touched,
    onTouchStart: touched,
  };

  // Desktop panel: close on a click outside or Escape.
  useEffect(() => {
    if (!open || phone) return;
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, phone]);

  const openItem = (n: NotificationItem) => {
    if (!n.read) void markAsRead(n.id);
    setOpen(false);
    if (n.linkUrl) router.push(n.linkUrl);
  };

  const panel = (title: boolean) => (
    <div {...activityProps}>
    <Panel
      items={notifications}
      unread={unreadCount}
      onOpen={openItem}
      onMarkAll={() => void markAllAsRead()}
      onClose={() => setOpen(false)}
      showTitle={title}
    />
    </div>
  );

  return (
    <div
      ref={wrapRef}
      className="relative"
      onPointerEnter={(e) => {
        setViaMouse(e.pointerType === 'mouse');
        if (e.pointerType === 'mouse') setHovering(true);
      }}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setHovering(false)}
      onPointerDown={(e) => setViaMouse(e.pointerType === 'mouse')}
    >
      <BellButton count={unreadCount} active={open} onClick={() => setOpen((o) => !o)} />

      {phone ? (
        <Sheet open={open} onClose={() => setOpen(false)} title="Notifications">
          {panel(false)}
        </Sheet>
      ) : (
        <AnimatePresence>
          {open && (
            <motion.div
              role="dialog"
              aria-label="Notifications"
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={{ duration: 0.15, ease: 'easeOut' }}
              className="kz-island absolute right-0 top-full z-50 mt-2 max-h-[70vh] w-[24rem] max-w-[calc(100vw-2rem)] overflow-y-auto overscroll-contain rounded-[16px] p-2 pt-3"
            >
              {panel(true)}
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </div>
  );
};

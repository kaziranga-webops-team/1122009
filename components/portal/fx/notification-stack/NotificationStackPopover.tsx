'use client';

import React, { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCheck } from '@/components/icons/animated/check-check';
import { ArrowRight } from '@/components/icons/animated/arrow-right';
import { cn } from '@/lib/core/utils';
import type { NotificationItem } from '@/types/portal';
import { SIGN } from '@/components/portal/fx/shared';
import { CaughtUpChit } from './CaughtUpChit';
import { NotificationStackCard } from './NotificationStackCard';
import type { StackNotice } from './types';
import { noticeFromNotification } from './utils';

/* ─── Bell popover ───────────────────────────────────────────────────── */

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

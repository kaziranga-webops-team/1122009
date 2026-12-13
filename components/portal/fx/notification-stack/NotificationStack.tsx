'use client';

/**
 * Notification stack, Kaziranga-post edition.
 *
 * Every notice is an inland-letter / telegram chit: a gamosa weave down the
 * left edge, a perforated tone stamp, an
 * Akasha label line ("DONE · KAZIRANGA POST") and the message in Mukta.
 *
 * Exports (each in its own file in this folder)
 *  - NoticeChit             one chit (presentational)
 *  - NotificationStack      the toast viewport used by <ToastProvider> (this file)
 *  - NotificationStackCard  an in-page stack (dashboard, any panel)
 *  - NotificationStackPopover  the bell's stack: floating chits, no panel chrome
 *  - toneForNotificationType   NotificationItem['type'] -> FxTone (utils.ts)
 *
 * Behaviour comes from SwipeStack (newest in front, two peeking, fan out on
 * hover / focus, swipe or flick sideways to dismiss, Delete key dismisses).
 * Floating things get the soft warm shadow, never the offset-print one.
 */

import { useCallback } from 'react';
import { SwipeStack } from '@/components/portal/fx/swipe-stack/SwipeStack';
import type { SwipeStackRenderState } from '@/components/portal/fx/swipe-stack/types';
import { TONE } from '@/components/portal/fx/shared';
import { NoticeChit } from './NoticeChit';
import type { StackNotice } from './types';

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

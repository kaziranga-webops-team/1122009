'use client';

import { useCallback, type ReactNode } from 'react';
import { SwipeStack } from '@/components/portal/fx/swipe-stack/SwipeStack';
import type { SwipeStackRenderState } from '@/components/portal/fx/swipe-stack/types';
import { TONE } from '@/components/portal/fx/shared';
import { CaughtUpChit } from './CaughtUpChit';
import { NoticeChit } from './NoticeChit';
import type { StackNotice } from './types';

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

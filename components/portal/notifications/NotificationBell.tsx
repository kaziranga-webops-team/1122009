'use client';

import React, { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useNotifications } from '@/context/NotificationContext';
import { BellButton, NotificationStackPopover } from '@/components/portal/fx';

/**
 * The bell, top right where people look for it (Jakob's law). It opens the
 * notification stack in place: letters float under it, newest in front.
 * Swiping one away marks it read; opening one goes where it points.
 */
export const NotificationBell: React.FC = () => {
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const bellRef = useRef<HTMLButtonElement>(null);
  const router = useRouter();

  return (
    <div className="relative">
      <BellButton ref={bellRef} count={unreadCount} active={open} onClick={() => setOpen((o) => !o)} />
      <NotificationStackPopover
        anchorRef={bellRef}
        open={open}
        onClose={() => setOpen(false)}
        notifications={notifications}
        onDismiss={(id) => void markAsRead(id)}
        onOpen={(n) => {
          void markAsRead(n.id);
          if (n.linkUrl) router.push(n.linkUrl);
        }}
        onMarkAllRead={() => void markAllAsRead()}
        onSeeAll={() => {
          setOpen(false);
          router.push('/dashboard/notifications');
        }}
      />
    </div>
  );
};

'use client';

import { NotificationStack, type NotificationStackProps } from '@/components/portal/fx/notification-stack/NotificationStack';
import { useMediaQuery } from '@/components/portal/fx/shared';

/** The toasts themselves. In a file of its own so the public pages, which never show one, don't download it. */
export default function ToastStack(props: Omit<NotificationStackProps, 'anchor'>) {
  const desktop = useMediaQuery('(min-width: 640px)');
  return <NotificationStack {...props} anchor={desktop ? 'top' : 'bottom'} label="Notifications" />;
}

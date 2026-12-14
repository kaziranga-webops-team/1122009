'use client';

import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { NotificationItem } from '@/types/portal';
import { useAuth } from './AuthContext';
import { isMockMode } from '@/lib/core/mode';
import { addReadReceipts, markNotificationRead, watchNotifications } from '@/lib/portal/db/people';
import { sendNotice } from '@/lib/portal/portalApi';
import { mockStore } from '@/lib/portal/firebase/mockStore';

interface NotificationContextType {
  notifications: NotificationItem[];
  unreadCount: number;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  refreshNotifications: () => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

/**
 * Read state for house-wide notices used to live in each browser. Anything a
 * browser still remembers is sent to the database once, then forgotten here.
 */
const LEGACY_READ_KEY = (uid: string) => `kazi_read_global_${uid}`;
function takeLegacyReads(uid: string): string[] {
  try {
    const raw = localStorage.getItem(LEGACY_READ_KEY(uid));
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

/** Identical notices (same kind, title and message) show once: the newest. */
const sameNotice = (n: NotificationItem) =>
  `${n.userId === 'GLOBAL' ? 'all' : n.userId === 'SUPER_ADMIN' ? 'admin' : 'me'}|${n.title}|${n.message}`;

function foldRepeats(list: NotificationItem[]): { shown: NotificationItem[]; idsOf: Map<string, string[]> } {
  const byKey = new Map<string, NotificationItem[]>();
  for (const n of list) byKey.set(sameNotice(n), [...(byKey.get(sameNotice(n)) ?? []), n]);
  const idsOf = new Map<string, string[]>();
  const shown: NotificationItem[] = [];
  for (const group of byKey.values()) {
    const newest = group[0]; // the list is newest first
    shown.push({ ...newest, read: group.every((n) => n.read) });
    idsOf.set(newest.id, group.map((n) => n.id));
  }
  return { shown, idsOf };
}

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  // Shown notice id → every identical notice it stands for.
  const groupIds = useRef<Map<string, string[]>>(new Map());

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      return;
    }

    if (isMockMode) {
      const loadMockNotifs = () => {
        const notifs = mockStore.getNotifications(user.uid);
        setNotifications(notifs);
      };
      loadMockNotifs();
      const unsubscribe = mockStore.subscribe(loadMockNotifs);
      return () => unsubscribe();
    } else {
      // One live feed of everything this person may see (row level
      // security filters it): their own, house-wide (with their own read
      // receipts, the same on every device) and, for super admins, theirs.
      const monthAgo = Date.now() - 30 * 24 * 3600 * 1000;
      const myEmail = (user.email || '').toLowerCase();
      const stopWatching = watchNotifications(
        (all) => {
          const mine = all.filter((n) => {
            if (n.userId === user.uid || n.userId === myEmail) return true;
            if (n.userId === 'SUPER_ADMIN') return user.role === 'SUPER_ADMIN';
            // House-wide notices are for what is happening now: skip old ones,
            // and the "event removed" notices that used to go to everyone.
            return n.userId === 'GLOBAL' && !/event removed/i.test(n.title || '') && new Date(n.createdAt).getTime() >= monthAgo;
          });
          mine.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
          const { shown, idsOf } = foldRepeats(mine);
          groupIds.current = idsOf;
          setNotifications(shown);
        },
        (error) => {
          console.debug('Notification feed notice:', error?.message || error);
        }
      );

      // Reads this browser remembered from before: sent once, then dropped.
      const legacy = takeLegacyReads(user.uid);
      if (legacy.length) {
        addReadReceipts(user.uid, legacy)
          .then(() => localStorage.removeItem(LEGACY_READ_KEY(user.uid)))
          .catch(() => {
            // Kept for the next visit.
          });
      }

      // Deadline alerts
      // The server writes "closing soon" notices; it skips any already sent.
      try {
        if (!sessionStorage.getItem('kz-deadlines-checked')) {
          sessionStorage.setItem('kz-deadlines-checked', '1');
          sendNotice({ kind: 'DEADLINES' });
        }
      } catch {
        sendNotice({ kind: 'DEADLINES' });
      }

      return () => stopWatching();
    }
  }, [user]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAsRead = async (id: string) => {
    if (!user) return;

    if (isMockMode) {
      mockStore.markNotificationAsRead(id);
      return;
    }

    const item = notifications.find((n) => n.id === id);
    const ids = groupIds.current.get(id) ?? [id];
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    try {
      if (item?.userId === 'GLOBAL' || item?.isGlobal) await addReadReceipts(user.uid, ids);
      else await Promise.all(ids.map((x) => markNotificationRead(x)));
    } catch (err) {
      console.error('Error marking notification read:', err);
    }
  };

  const markAllAsRead = async () => {
    if (!user) return;

    if (isMockMode) {
      mockStore.markAllNotificationsAsRead(user.uid);
      return;
    }

    const unread = notifications.filter((n) => !n.read);
    const all = (n: NotificationItem) => groupIds.current.get(n.id) ?? [n.id];
    const globalIds = unread.filter((n) => n.userId === 'GLOBAL' || n.isGlobal).flatMap(all);
    const personalIds = unread.filter((n) => !(n.userId === 'GLOBAL' || n.isGlobal)).flatMap(all);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    try {
      await Promise.all([
        addReadReceipts(user.uid, globalIds),
        ...personalIds.map((x) =>
          markNotificationRead(x).catch((err) => console.warn('Could not mark personal notification read:', x, err))
        ),
      ]);
    } catch (err) {
      console.error('Error marking all notifications read:', err);
    }
  };

  const refreshNotifications = () => {
    if (user && isMockMode) {
      setNotifications(mockStore.getNotifications(user.uid));
    }
  };

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        markAsRead,
        markAllAsRead,
        refreshNotifications,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) throw new Error('useNotifications must be used within a NotificationProvider');
  return context;
};

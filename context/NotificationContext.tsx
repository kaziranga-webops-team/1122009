'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { NotificationItem } from '@/types/portal';
import { useAuth } from './AuthContext';
import { isMockMode } from '@/lib/core/mode';
import { markNotificationRead, watchNotifications } from '@/lib/portal/db/people';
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

const getReadGlobalIds = (uid: string): Set<string> => {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = localStorage.getItem(`kazi_read_global_${uid}`);
    return raw ? new Set(JSON.parse(raw)) : new Set();
  } catch {
    return new Set();
  }
};

const saveReadGlobalId = (uid: string, notifId: string) => {
  if (typeof window === 'undefined') return;
  try {
    const set = getReadGlobalIds(uid);
    set.add(notifId);
    localStorage.setItem(`kazi_read_global_${uid}`, JSON.stringify(Array.from(set)));
  } catch {}
};

const saveAllReadGlobalIds = (uid: string, notifIds: string[]) => {
  if (typeof window === 'undefined') return;
  try {
    const set = getReadGlobalIds(uid);
    notifIds.forEach(id => set.add(id));
    localStorage.setItem(`kazi_read_global_${uid}`, JSON.stringify(Array.from(set)));
  } catch {}
};

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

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
      // Live notifications
      let userNotifs: NotificationItem[] = [];
      let globalNotifs: NotificationItem[] = [];
      let adminNotifs: NotificationItem[] = [];

      const publishNotifications = () => {
        const readGlobalSet = getReadGlobalIds(user.uid);
        const notifMap = new Map<string, NotificationItem>();

        // 1. Process super admin notifications
        adminNotifs.forEach((item) => {
          notifMap.set(item.id, item);
        });

        // 2. Process direct user notifications
        userNotifs.forEach((item) => {
          notifMap.set(item.id, item);
        });

        // 3. Process global announcements with user-scoped read status
        globalNotifs.forEach((item) => {
          const isRead = Boolean(item.read || readGlobalSet.has(item.id));
          notifMap.set(item.id, { ...item, read: isRead });
        });

        const sorted = Array.from(notifMap.values()).sort((a, b) => {
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });

        setNotifications(sorted);
      };

      // One live feed of everything this person may see (row level
      // security filters it), split into the three kinds the bell shows.
      const monthAgo = Date.now() - 30 * 24 * 3600 * 1000;
      const myEmail = (user.email || '').toLowerCase();
      const stopWatching = watchNotifications(
        (all) => {
          userNotifs = all.filter((n) => n.userId === user.uid || n.userId === myEmail);
          // House-wide notices are for what is happening now: skip old ones,
          // and the "event removed" notices that used to go to everyone.
          globalNotifs = all.filter(
            (n) =>
              n.userId === 'GLOBAL' &&
              !/event removed/i.test(n.title || '') &&
              new Date(n.createdAt).getTime() >= monthAgo
          );
          adminNotifs = user.role === 'SUPER_ADMIN' ? all.filter((n) => n.userId === 'SUPER_ADMIN') : [];
          publishNotifications();
        },
        (error) => {
          console.debug('Notification feed notice:', error?.message || error);
        }
      );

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

    try {
      const item = notifications.find((n) => n.id === id);

      // 1. Global announcement: user-scoped read tracking (prevents permission denied and cross-user pollution)
      if (item?.userId === 'GLOBAL' || item?.isGlobal) {
        saveReadGlobalId(user.uid, id);
        setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
        return;
      }

      // 2. User direct personal notification
      await markNotificationRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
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

    try {
      const unread = notifications.filter((n) => !n.read);
      const globalIdsToMark: string[] = [];
      const personalNotifUpdates: Promise<any>[] = [];

      unread.forEach((n) => {
        if (n.userId === 'GLOBAL' || n.isGlobal) {
          globalIdsToMark.push(n.id);
        } else {
          personalNotifUpdates.push(
            markNotificationRead(n.id).catch((err) => {
              console.warn('Could not mark personal notification read:', n.id, err);
            })
          );
        }
      });

      if (globalIdsToMark.length > 0) {
        saveAllReadGlobalIds(user.uid, globalIdsToMark);
      }

      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));

      await Promise.all(personalNotifUpdates);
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

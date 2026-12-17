'use client';

import { useEffect, useMemo, useState } from 'react';
import { THEME_STORAGE_KEY } from '@/lib/core/theme';
import { useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Calendar,
  CalendarCheck,
  ClipboardList,
  User,
  Bell,
  Shield,
  Users,
  History,
  PlusCircle,
  Sun,
  LogOut,
  Sparkles,
  Megaphone,
  Globe,
  GraduationCap,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { isMockMode } from '@/lib/core/mode';
import { mockStore } from '@/lib/portal/firebase/mockStore';
import { canOrganiseEvents, canUsePortalAdmin } from '@/lib/portal/permissions';
import { getListableEvents } from '@/lib/portal/listableEvents';
import { eventHref } from '@/components/portal/home/blocks/utils';
import type { EventItem } from '@/types/portal';
import type { CommandItem } from './types';

/**
 * Every command this person can run: places to go by role, quick actions,
 * and every event they can see. Events load once, when search first opens
 * (`active`), so the top bar costs nothing until someone searches.
 */
export function useCommands(onClose: () => void, active = true): CommandItem[] {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [events, setEvents] = useState<EventItem[] | null>(null);

  useEffect(() => {
    if (!active || events || !user) return;
    let alive = true;
    (isMockMode ? Promise.resolve(mockStore.getEvents()) : getListableEvents(user.role))
      .then((list) => alive && setEvents(list))
      .catch(() => alive && setEvents([]));
    return () => {
      alive = false;
    };
  }, [active, events, user]);

  const toggleTheme = () => {
    const isDark = document.documentElement.classList.contains('dark');
    const next = !isDark;
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem(THEME_STORAGE_KEY, next ? 'dark' : 'light');
    onClose();
  };

  const commands: CommandItem[] = useMemo(() => {
    if (!user) return [];

    const items: CommandItem[] = [
      // Navigation
      {
        id: 'nav-dash',
        label: 'Dashboard',
        category: 'Navigation',
        icon: LayoutDashboard,
        hint: 'Home & stats',
        onSelect: () => {
          router.push('/dashboard');
          onClose();
        },
        keywords: ['home', 'main', 'overview'],
      },
      {
        id: 'nav-events',
        label: 'Events',
        category: 'Navigation',
        icon: Calendar,
        hint: 'Browse and register',
        onSelect: () => {
          router.push('/dashboard/events');
          onClose();
        },
        keywords: ['competitions', 'hackathons', 'tournaments', 'sports'],
      },
      {
        id: 'nav-regs',
        label: 'My Registrations',
        category: 'Navigation',
        icon: CalendarCheck,
        hint: 'View entries & deliverables',
        onSelect: () => {
          router.push('/dashboard/my-registrations');
          onClose();
        },
        keywords: ['registrations', 'submissions', 'schedule', 'events'],
      },
      {
        id: 'nav-profile',
        label: 'Profile & Academic Details',
        category: 'Navigation',
        icon: User,
        hint: 'Account settings',
        onSelect: () => {
          router.push('/dashboard/profile');
          onClose();
        },
        keywords: ['account', 'phone', 'whatsapp', 'region', 'level'],
      },
      {
        id: 'nav-notifs',
        label: 'Notifications',
        category: 'Navigation',
        icon: Bell,
        hint: 'Updates and team invites',
        onSelect: () => {
          router.push('/dashboard/notifications');
          onClose();
        },
        keywords: ['alerts', 'messages', 'updates'],
      },
    ];

    // Admin commands
    if (canUsePortalAdmin(user.role)) {
      items.push({
          id: 'admin-dash',
          label: 'Insights',
          category: 'Organise',
          icon: LayoutDashboard,
          onSelect: () => {
            router.push('/admin/dashboard');
            onClose();
          },
          keywords: ['control', 'management'],
        });
    }
    if (canOrganiseEvents(user.role)) {
      items.push(
        {
          id: 'admin-events',
          label: 'Manage events',
          category: 'Organise',
          icon: Calendar,
          onSelect: () => {
            router.push('/admin/events');
            onClose();
          },
        },
        {
          id: 'admin-regs',
          label: 'Registrations',
          category: 'Organise',
          icon: ClipboardList,
          onSelect: () => {
            router.push('/admin/registrations');
            onClose();
          },
          keywords: ['export', 'csv', 'roster'],
        },
        {
          id: 'admin-new-event',
          label: 'New event',
          category: 'Quick Actions',
          icon: PlusCircle,
          hint: 'Draft an event',
          onSelect: () => {
            router.push('/admin/events/new');
            onClose();
          },
        }
      );
    }

    // Super Admin commands
    if (user.role === 'SUPER_ADMIN') {
      items.push(
        {
          id: 'super-dash',
          label: 'House overview',
          category: 'House admin',
          icon: Shield,
          onSelect: () => {
            router.push('/super-admin/dashboard');
            onClose();
          },
        },
        {
          id: 'super-members',
          label: 'Members & roles',
          category: 'House admin',
          icon: Users,
          onSelect: () => {
            router.push('/super-admin/roles');
            onClose();
          },
        },
        {
          id: 'super-logs',
          label: 'Activity log',
          category: 'House admin',
          icon: History,
          onSelect: () => {
            router.push('/super-admin/audit-logs');
            onClose();
          },
        },
        {
          id: 'super-bar',
          label: 'Website bar (switch it on or off)',
          category: 'House admin',
          icon: Megaphone,
          onSelect: () => {
            router.push('/admin/announcements/bar');
            onClose();
          },
        },
        {
          id: 'super-website',
          label: 'Edit the website',
          category: 'House admin',
          icon: Globe,
          onSelect: () => {
            router.push('/admin/content/council_members');
            onClose();
          },
        },
        {
          id: 'super-study',
          label: 'Edit the Study zone',
          category: 'House admin',
          icon: GraduationCap,
          onSelect: () => {
            router.push('/admin/content/academic_dates');
            onClose();
          },
        }
      );
    }

    // Quick Actions
    items.push(
      {
        id: 'action-switch-ui',
        label: 'Switch to NeoB UI ✦',
        category: 'Quick Actions',
        icon: Sparkles,
        hint: 'Switch to Neo-Brutalist frontend theme',
        onSelect: () => {
          onClose();
          if (typeof window !== 'undefined') {
            try {
              localStorage.setItem('kazi_preferred_ui', 'neob');
              document.cookie = 'kazi_preferred_ui=neob; path=/; max-age=31536000; SameSite=Lax';
            } catch {}
            window.location.href = '/neob/dashboard';
          }
        },
        keywords: ['neob', 'switch', 'theme', 'ui', 'neo', 'brutalist'],
      },
      {
        id: 'action-theme',
        label: 'Switch Color Theme',
        category: 'Quick Actions',
        icon: Sun,
        hint: 'Toggle dark / light mode',
        onSelect: toggleTheme,
        keywords: ['dark', 'light', 'mode'],
      },
      {
        id: 'action-logout',
        label: 'Sign Out',
        category: 'Quick Actions',
        icon: LogOut,
        hint: 'Sign out of the portal',
        onSelect: () => {
          onClose();
          logout();
        },
        keywords: ['exit', 'leave'],
      }
    );

    // Every event this person can see, to jump straight to it.
    (events ?? []).forEach((ev) => {
        items.push({
          id: `event-${ev.id}`,
          label: ev.name,
          category: 'Competitions',
          icon: Sparkles,
          hint: Array.isArray(ev.category) ? ev.category.join(' · ') : ev.category,
          onSelect: () => {
            router.push(eventHref(ev));
            onClose();
          },
          keywords: [ev.name, ...(Array.isArray(ev.category) ? ev.category : [ev.category || ''])],
        });
      });

    return items;
  }, [user, router, events]);

  return commands;
}

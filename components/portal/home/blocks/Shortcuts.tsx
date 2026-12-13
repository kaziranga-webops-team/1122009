'use client';

import React from 'react';
import Link from 'next/link';
import { BookOpen, CalendarCheck, CalendarPlus, ClipboardList, Crown, FileText, LayoutDashboard, MapPin, Ticket, UserRound, Users, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/core/utils';
import { canManageRoles, canOrganiseEvents, canUsePortalAdmin } from '@/lib/portal/permissions';
import type { UserRole } from '@/types/portal';

interface Shortcut {
  label: string;
  href: string;
  icon: LucideIcon;
  tone: string;
}

const TONES = {
  green: 'bg-[#0f5e48] text-[#f5e9cf]',
  red: 'bg-[#c8102e] text-[#f5e9cf]',
  blue: 'bg-[#2343b8] text-[#f5e9cf]',
  gold: 'bg-[#f6b51e] text-[#1c130c]',
  pink: 'bg-[#e2387a] text-[#f5e9cf]',
  orange: 'bg-[#f08a24] text-[#1c130c]',
  ink: 'bg-[#1c130c] text-[#f6b51e]',
  brass: 'bg-[#9c5d14] text-[#f5e9cf]',
};

/**
 * Where this person is likely to go next, most specific to their role first.
 * Eight at most: two rows of four on a phone, one row on a wide screen.
 */
export function shortcutsFor(role: UserRole | undefined): Shortcut[] {
  const list: Shortcut[] = [];
  if (canUsePortalAdmin(role)) list.push({ label: 'Insights', href: '/admin/dashboard', icon: LayoutDashboard, tone: TONES.ink });
  if (canOrganiseEvents(role)) {
    list.push(
      { label: 'New event', href: '/admin/events/new', icon: CalendarPlus, tone: TONES.red },
      { label: 'Manage events', href: '/admin/events', icon: ClipboardList, tone: TONES.blue },
      { label: 'Sign-ups', href: '/admin/registrations', icon: Users, tone: TONES.brass },
    );
  }
  if (canManageRoles(role)) list.push({ label: 'People', href: '/super-admin/dashboard', icon: Crown, tone: TONES.gold });

  const member: Shortcut[] = [
    { label: 'Events', href: '/dashboard/events', icon: Ticket, tone: TONES.green },
    { label: 'My registrations', href: '/dashboard/my-registrations', icon: CalendarCheck, tone: TONES.pink },
    { label: 'Meetups', href: '/meetups', icon: MapPin, tone: TONES.orange },
    { label: 'Study', href: '/study', icon: BookOpen, tone: TONES.blue },
    { label: 'Notes', href: '/study/notes', icon: FileText, tone: TONES.brass },
    { label: 'Communities', href: '/communities', icon: Users, tone: TONES.red },
    { label: 'Profile', href: '/dashboard/profile', icon: UserRound, tone: TONES.gold },
  ];
  for (const m of member) {
    if (list.length >= 8) break;
    list.push(m);
  }
  return list;
}

export const Shortcuts: React.FC<{ items: Shortcut[] }> = ({ items }) => (
  <nav aria-label="Shortcuts">
    <ul className="grid grid-cols-4 lg:grid-cols-8 gap-x-2 gap-y-4">
      {items.map((s) => (
        <li key={s.href}>
          <Link href={s.href} className="group flex flex-col items-center gap-2 text-center">
            <span
              className={cn(
                'grid place-items-center w-14 h-14 sm:w-16 sm:h-16 rounded-2xl transition-transform duration-200 group-hover:-translate-y-0.5',
                s.tone
              )}
            >
              <s.icon className="w-6 h-6" strokeWidth={1.9} aria-hidden />
            </span>
            <span className="text-[0.75rem] sm:text-[0.8125rem] font-semibold text-ink leading-tight">{s.label}</span>
          </Link>
        </li>
      ))}
    </ul>
  </nav>
);

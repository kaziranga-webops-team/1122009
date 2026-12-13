'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, useReducedMotion } from 'framer-motion';
import { Briefcase, Globe, type LucideIcon } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/core/utils';
import { canManageRoles, writableResources } from '@/lib/portal/permissions';
import { MEMBER_TABS, SUPER_ADMIN_HUBS, isNavItemActive, organiseItems, type NavItem } from './navConfig';
import { createActions, organiserShortcuts } from './organiserShortcuts';
import { CreateMenu } from './CreateMenu';
import { Sheet, SheetLink } from './Sheet';

interface Group {
  label: string;
  items: NavItem[];
}

/** Names that read well on a phone, where the hub's own tab row is out of sight. */
const SHORT_NAMES: Record<string, string> = {
  '/admin/dashboard': 'Event numbers',
};

/** Short tab names for the bar. */
const TAB_NAMES: Record<string, string> = {
  '/dashboard/my-registrations': 'Registered',
  '/dashboard/house-cup': 'Leaderboard',
  '/dashboard/communities': 'Communities',
};

/** Everything a role manages, grouped by what it is for. */
function manageGroups(role: Parameters<typeof organiseItems>[0]): Group[] {
  // The super admin: the same five places as the sidebar; each place's
  // screens are the tab row at the top of its pages.
  if (canManageRoles(role)) {
    return [{ label: 'Manage', items: SUPER_ADMIN_HUBS.map((h) => ({ label: h.label, href: h.href, icon: h.icon, match: h.match })) }];
  }
  const groups: Group[] = [];
  const organise = organiseItems(role).map((i) => ({ ...i, label: SHORT_NAMES[i.href] ?? i.label, match: [i.href] }));
  if (organise.length) groups.push({ label: 'Events', items: organise });
  if (writableResources(role).length) {
    groups.push({
      label: 'Website',
      items: [{ label: role === 'ADMIN' ? 'Edit the website' : 'Events on the website', href: '/admin/content/events', icon: Globe, match: ['/admin/content'] }],
    });
  }
  return groups;
}

/** A tab: icon over a short name; the current one sits on a filled ink pill. */
function Tab({ href, label, icon: Icon, active, onClick }: { href?: string; label: string; icon: LucideIcon; active: boolean; onClick?: () => void }) {
  const reduce = useReducedMotion();
  const inner = (
    <>
      {active && (
        <motion.span
          layoutId="kz-island-pill"
          transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 520, damping: 40 }}
          className="absolute inset-1 rounded-[12px] bg-ink"
          aria-hidden
        />
      )}
      <Icon className={cn('relative h-[21px] w-[21px]', active ? 'stroke-[2.3]' : 'stroke-[1.8]')} aria-hidden />
      <span className={cn('relative max-w-full truncate px-0.5 text-[0.6563rem] leading-none', active ? 'font-bold' : 'font-medium')}>{label}</span>
    </>
  );
  const cls = cn(
    'relative flex h-14 w-full flex-col items-center justify-center gap-1 rounded-[12px] transition-colors duration-150',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface-raised',
    active ? 'text-surface' : 'text-ink-muted hover:text-ink'
  );
  return (
    <li className="min-w-0 flex-1">
      {href ? (
        <Link href={href} aria-current={active ? 'page' : undefined} className={cls}>
          {inner}
        </Link>
      ) : (
        <button type="button" onClick={onClick} aria-haspopup="dialog" aria-expanded={active} className={cls}>
          {inner}
        </button>
      )}
    </li>
  );
}

/** Pages whose own main action sits above the bar (one primary action a screen). */
const NO_CREATE = [/^\/dashboard\/events\/[^/]+\/subevents\//, /^\/admin\/events\/new$/];

/**
 * Phones: a pale floating tab bar above the bottom edge (the iOS 26 and
 * Material 3 Expressive shape) with the places to go, and for anyone who can
 * add things a + button above its right end that opens what their role may
 * add (CreateMenu). Five tabs at most (Hick), in the thumb zone (Fitts); your
 * account is the avatar at the top right. Main carries matching bottom
 * padding (AppShell), so neither ever covers the end of a page.
 */
export const BottomNav: React.FC = () => {
  const pathname = usePathname();
  const { user } = useAuth();
  const [sheet, setSheet] = useState(false);

  useEffect(() => setSheet(false), [pathname]);

  if (!user) return null;

  const groups = manageGroups(user.role);
  const quick = organiserShortcuts(user).filter((s) => !s.primary);
  const adds = NO_CREATE.some((r) => r.test(pathname)) ? [] : createActions(user);
  const manageName = canManageRoles(user.role) ? 'Manage' : 'Organise';
  const manages = groups.length > 0;
  // Five tabs at most (more and the labels can't fit a phone). Organisers'
  // fifth is Manage, so Communities moves into that sheet for them.
  const kept = manages ? MEMBER_TABS.filter((t) => t.href !== '/dashboard/communities') : MEMBER_TABS;
  const moved = MEMBER_TABS.filter((t) => !kept.includes(t));
  // Home sits in the middle of the bar, where the thumb rests (bottom centre
  // is the easiest reach on a phone; Fitts): two places either side of it.
  const home = kept.find((t) => t.href === '/dashboard');
  const rest = kept.filter((t) => t !== home);
  const tabs = home ? [...rest.slice(0, 2), home, ...rest.slice(2)] : kept;
  const manageActive =
    groups.some((g) => g.items.some((i) => isNavItemActive(i, pathname))) || moved.some((i) => isNavItemActive(i, pathname));

  return (
    <>
      <nav aria-label="Primary" className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] md:hidden">
        <div className="relative mx-auto max-w-[26rem]">
          <CreateMenu actions={adds} />
          <ul className="kz-island pointer-events-auto relative z-10 flex items-center rounded-[16px] p-1">
            {tabs.map((item) => (
              <Tab
                key={item.href}
                href={item.href}
                label={TAB_NAMES[item.href] ?? item.label}
                icon={item.icon}
                active={!sheet && isNavItemActive(item, pathname)}
              />
            ))}
            {manages && <Tab label={manageName} icon={Briefcase} active={sheet || manageActive} onClick={() => setSheet(true)} />}
          </ul>
        </div>
      </nav>

      <Sheet open={sheet} onClose={() => setSheet(false)} title={manageName}>
        {quick.length > 0 && (
          <ul className="grid grid-cols-2 gap-2 px-1 pt-1" aria-label="Shortcuts">
            {quick.map((s) => (
              <li key={s.id}>
                <Link
                  href={s.href}
                  className="flex h-full min-h-[4.5rem] flex-col justify-between gap-2 rounded-[12px] bg-surface-sunken p-3 text-[0.875rem] font-semibold text-ink transition-colors hover:bg-brand/10"
                >
                  <s.icon className="h-5 w-5 text-brand" aria-hidden />
                  {s.label}
                </Link>
              </li>
            ))}
          </ul>
        )}
        {moved.length > 0 && (
          <section className="pt-4">
            <h3 className="px-3 pb-1 text-[0.8125rem] font-semibold text-ink-faint">You</h3>
            {moved.map((i) => (
              <SheetLink key={i.href} href={i.href} icon={i.icon} label={i.label} active={isNavItemActive(i, pathname)} />
            ))}
          </section>
        )}
        {groups.map((g) => (
          <section key={g.label} className="pt-4">
            <h3 className="px-3 pb-1 text-[0.8125rem] font-semibold text-ink-faint">{g.label}</h3>
            {g.items.map((i) => (
              <SheetLink key={i.href} href={i.href} icon={i.icon} label={i.label} active={isNavItemActive(i, pathname)} />
            ))}
          </section>
        ))}
      </Sheet>
    </>
  );
};

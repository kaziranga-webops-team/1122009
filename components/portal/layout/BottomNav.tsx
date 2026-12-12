'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { Briefcase, Globe, PlusCircle, type LucideIcon } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/core/utils';
import { canManageRoles, writableResources } from '@/lib/portal/permissions';
import { MEMBER_TABS, SUPER_ADMIN_HUBS, isNavItemActive, organiseItems, type NavItem } from './navConfig';
import { Sheet, SheetLink } from './Sheet';

interface Group {
  label: string;
  items: NavItem[];
}

/** Names that read well on a phone, where the hub's own tab row is out of sight. */
const SHORT_NAMES: Record<string, string> = {
  '/admin/events': 'Manage events',
  '/admin/dashboard': 'Event insights',
};

/** Short tab names for the bar. */
const TAB_NAMES: Record<string, string> = {
  '/dashboard/my-registrations': 'Tickets',
  '/dashboard/house-cup': 'Leaderboard',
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
      items: [{ label: role === 'ADMIN' ? 'Edit the website' : 'Sessions on the website', href: '/admin/content/events', icon: Globe, match: ['/admin/content'] }],
    });
  }
  return groups;
}

/** A tab: icon over a short name; the current one is underlined with a painted stroke. */
function Tab({ href, label, icon: Icon, active, onClick }: { href?: string; label: string; icon: LucideIcon; active: boolean; onClick?: () => void }) {
  const inner = (
    <>
      <Icon className={cn('h-[22px] w-[22px] transition-transform duration-200', active ? 'stroke-[2.3] -translate-y-0.5' : 'stroke-[1.8]')} aria-hidden />
      <span className={cn('max-w-full truncate text-[0.7rem] leading-none', active ? 'font-bold' : 'font-medium')}>{label}</span>
      {active && (
        <motion.span
          layoutId="ed-tab-stroke"
          transition={{ type: 'spring', stiffness: 500, damping: 38 }}
          className="absolute bottom-1.5 h-[3px] w-7 rounded-full bg-ornament"
          aria-hidden
        />
      )}
    </>
  );
  const cls = cn(
    'relative flex h-16 w-full flex-col items-center justify-center gap-1.5 transition-colors',
    active ? 'text-ink' : 'text-ink-muted hover:text-ink'
  );
  return (
    <li className="min-w-0">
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

/**
 * Phones: the member's four places in the thumb zone (Fitts), plus Organise
 * for people who run things. Your account is the avatar at the top right, so
 * this bar is only about where to go.
 */
export const BottomNav: React.FC = () => {
  const pathname = usePathname();
  const { user } = useAuth();
  const [sheet, setSheet] = useState(false);

  useEffect(() => setSheet(false), [pathname]);

  if (!user) return null;

  const groups = manageGroups(user.role);
  const manageName = canManageRoles(user.role) ? 'Manage' : 'Organise';
  const manages = groups.length > 0;
  // Five tabs at most (more and the labels can't fit a phone). Organisers'
  // fifth is Manage, so Communities moves into that sheet for them.
  const tabs = manages ? MEMBER_TABS.filter((t) => t.href !== '/dashboard/communities') : MEMBER_TABS;
  const moved = MEMBER_TABS.filter((t) => !tabs.includes(t));
  const manageActive =
    groups.some((g) => g.items.some((i) => isNavItemActive(i, pathname))) || moved.some((i) => isNavItemActive(i, pathname));

  return (
    <>
      <nav aria-label="Primary" className="pointer-events-none fixed inset-x-0 bottom-0 z-40 md:hidden">
        <ul
          className={cn(
            'pointer-events-auto grid border-t border-hairline bg-surface-raised px-1 pb-[env(safe-area-inset-bottom)]',
            tabs.length + (manages ? 1 : 0) >= 5 ? 'grid-cols-5' : 'grid-cols-4'
          )}
        >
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
      </nav>

      <Sheet open={sheet} onClose={() => setSheet(false)} title={manageName}>
        {organiseItems(user.role).length > 0 && (
          <Link href="/admin/events/new" className="mb-2 flex h-12 items-center justify-center gap-2 rounded-xl bg-brand text-[0.9375rem] font-bold text-brand-contrast">
            <PlusCircle className="h-5 w-5" aria-hidden /> New event
          </Link>
        )}
        {moved.length > 0 && (
          <section className="pt-3">
            <h3 className="px-3 pb-1 font-sign text-[0.7rem] uppercase tracking-[0.12em] text-ink-faint">You</h3>
            {moved.map((i) => (
              <SheetLink key={i.href} href={i.href} icon={i.icon} label={i.label} active={isNavItemActive(i, pathname)} />
            ))}
          </section>
        )}
        {groups.map((g) => (
          <section key={g.label} className="pt-3">
            <h3 className="px-3 pb-1 font-sign text-[0.7rem] uppercase tracking-[0.12em] text-ink-faint">{g.label}</h3>
            {g.items.map((i) => (
              <SheetLink key={i.href} href={i.href} icon={i.icon} label={i.label} active={isNavItemActive(i, pathname)} />
            ))}
          </section>
        ))}
      </Sheet>
    </>
  );
};

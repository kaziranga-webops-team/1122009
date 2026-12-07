import { LayoutDashboard, Calendar, CalendarCog, ClipboardList, Users, Shield, Crown, FileSpreadsheet, History, FolderArchive, PlusCircle, Globe, Megaphone, UsersRound, Ticket, Trophy, HeartHandshake, GraduationCap, RadioTower, type LucideIcon } from 'lucide-react';
import type { UserRole } from '@/types/portal';
import { canManageRoles, canOrganiseEvents, canUsePortalAdmin, writableResources } from '@/lib/portal/permissions';

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Light this item for every page under these paths (a hub and its tabs). */
  match?: string[];
  /** Paths under `match` that belong to another item. */
  except?: string[];
}

/** Is this item the current page, or the hub the current page belongs to? */
export function isNavItemActive(item: NavItem, pathname: string): boolean {
  if (pathname === item.href) return true;
  const under = (p: string) => pathname === p || pathname.startsWith(p + '/');
  return (item.match ?? []).some(under) && !(item.except ?? []).some(under);
}

export interface NavSection {
  id: string;
  label: string;
  items: NavItem[];
  /** Optional shortcut rendered beside the section label. */
  action?: { label: string; href: string; icon: LucideIcon };
  /** Section is styled with the gold accent rather than the default. */
  accent?: boolean;
}

/** What every member comes to do: see what's on, join it, track it. */
const youSection: NavSection = {
  id: 'you',
  label: 'Member',
  items: [
    { label: 'Home', href: '/dashboard', icon: LayoutDashboard },
    { label: 'Events', href: '/dashboard/events', icon: Calendar, match: ['/dashboard/events'] },
    { label: 'My tickets', href: '/dashboard/my-registrations', icon: Ticket },
    { label: 'Leaderboard', href: '/dashboard/house-cup', icon: Trophy },
    { label: 'Communities', href: '/dashboard/communities', icon: Users },
  ],
};

/** The member's four places, in the bottom bar on phones (in this order). */
export const MEMBER_TABS: NavItem[] = youSection.items;

/**
 * Running events. Community heads, RCs and admins all organise; only the
 * portal admins get the overview, and only roles that can change the public
 * site get its content screen.
 */
/**
 * Running events and talking to members: the organisers' screens, in the order
 * they are used. Insights (numbers across every event) is for the house's
 * event managers, not community heads.
 */
export function organiseItems(role?: UserRole): NavItem[] {
  if (!canOrganiseEvents(role)) return [];
  const items: NavItem[] = [
    { label: 'Events', href: '/admin/events', icon: CalendarCog },
    { label: 'Registrations', href: '/admin/registrations', icon: ClipboardList },
    { label: 'Announcements', href: '/admin/announcements', icon: Megaphone },
    { label: 'Community pages', href: '/admin/community', icon: UsersRound },
  ];
  if (canUsePortalAdmin(role)) {
    items.push({ label: 'Contributors', href: '/admin/contributors', icon: HeartHandshake });
    items.push({ label: 'Insights', href: '/admin/dashboard', icon: Shield });
  }
  return items;
}

/**
 * The super admin's five places, one sidebar link each. A place's screens are
 * the tab row at the top of its pages, so the sidebar stays short (Hick's
 * law) and every screen is two clicks away at most:
 *   Events         running events: the list, sign-ups, the numbers
 *   Announcements  telling people: portal posts, the website bar, community pages
 *   People         who is in: members, roles, the access list, contributors, the log
 *   Website        what the public site shows
 *   Study zone     the Study zone and IITM corner pages of the site
 * Other roles keep Organise and Website (workSection below).
 */
export interface Hub {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  /** Every path that belongs to this place (it lights in the sidebar there). */
  match: string[];
  tabs: NavItem[];
}

const content = (resource: string, label: string): NavItem => ({ label, href: `/admin/content/${resource}`, icon: Globe });

const WEBSITE_TABS: NavItem[] = [
  content('council_members', 'Council'),
  content('events', 'Sessions & results'),
  content('meetups', 'Meetups'),
  content('gallery_items', 'Gallery'),
  content('episodes', 'Kaziranga Tak'),
  content('site_images', 'Site images'),
  content('site_sections', 'Sections'),
];

const STUDY_TABS: NavItem[] = [
  content('academic_dates', 'Academic calendar'),
  content('revision_sessions', 'Revision sessions'),
  content('study_resources', 'Study resources'),
  content('course_channels', 'YouTube channels'),
  content('study_links', 'Study links'),
  content('iitm_links', 'IITM corner'),
];

export const SUPER_ADMIN_HUBS: Hub[] = [
  {
    id: 'events',
    label: 'Events',
    href: '/admin/events',
    icon: CalendarCog,
    match: ['/admin/events', '/admin/registrations', '/admin/dashboard'],
    tabs: [
      { label: 'Events', href: '/admin/events', icon: CalendarCog },
      { label: 'Registrations', href: '/admin/registrations', icon: ClipboardList },
      { label: 'Insights', href: '/admin/dashboard', icon: Shield },
    ],
  },
  {
    id: 'announcements',
    label: 'Announcements',
    href: '/admin/announcements',
    icon: Megaphone,
    match: ['/admin/announcements', '/admin/community'],
    tabs: [
      { label: 'Announcements', href: '/admin/announcements', icon: Megaphone },
      { label: 'Website bar', href: '/admin/announcements/bar', icon: RadioTower },
      { label: 'Community pages', href: '/admin/community', icon: UsersRound },
    ],
  },
  {
    id: 'people',
    label: 'People',
    href: '/super-admin/dashboard',
    icon: Users,
    match: ['/super-admin', '/admin/contributors'],
    tabs: [
      { label: 'Overview', href: '/super-admin/dashboard', icon: Crown },
      { label: 'Members & roles', href: '/super-admin/roles', icon: Users },
      { label: 'Access list', href: '/super-admin/allowed-users', icon: FileSpreadsheet },
      { label: 'Contributors', href: '/admin/contributors', icon: HeartHandshake },
      { label: 'Past members', href: '/super-admin/historical-users', icon: FolderArchive },
      { label: 'Activity log', href: '/super-admin/audit-logs', icon: History },
    ],
  },
  { id: 'website', label: 'Website', href: WEBSITE_TABS[0].href, icon: Globe, match: WEBSITE_TABS.map((t) => t.href), tabs: WEBSITE_TABS },
  { id: 'study', label: 'Study zone', href: STUDY_TABS[0].href, icon: GraduationCap, match: STUDY_TABS.map((t) => t.href), tabs: STUDY_TABS },
];

/** The super admin's place that this page belongs to; none for other roles. */
export function hubFor(role: UserRole | undefined, pathname: string): Hub | undefined {
  if (!canManageRoles(role)) return undefined;
  const under = (p: string) => pathname === p || pathname.startsWith(p + '/');
  return SUPER_ADMIN_HUBS.find((h) => h.match.some(under));
}

/**
 * The work, as hubs rather than a dozen links. The super admin gets the five
 * places above. Others get Organise (events and everything around them) and,
 * when they can edit part of the public site, Website. Each hub's screens are
 * the tab row at the top of its pages.
 */
function workSection(role?: UserRole): NavSection | null {
  if (canManageRoles(role)) {
    return {
      id: 'work',
      label: 'Manage',
      action: { label: 'New event', href: '/admin/events/new', icon: PlusCircle },
      items: SUPER_ADMIN_HUBS.map((h) => ({ label: h.label, href: h.href, icon: h.icon, match: h.match })),
    };
  }
  const items: NavItem[] = [];
  if (organiseItems(role).length) {
    items.push({ label: 'Organise', href: '/admin/events', icon: CalendarCog, match: ['/admin'], except: ['/admin/content'] });
  }
  if (writableResources(role).length) {
    // Admins run events, meetups and the Study zone; other organisers edit
    // the website's events and sessions.
    items.push({
      label: role === 'ADMIN' ? 'Website' : 'Website events',
      href: '/admin/content/events',
      icon: Globe,
      match: ['/admin/content'],
    });
  }
  if (!items.length) return null;
  return {
    id: 'work',
    label: 'Organise',
    action: organiseItems(role).length ? { label: 'New event', href: '/admin/events/new', icon: PlusCircle } : undefined,
    items,
  };
}

/** The People screens (kept for older imports). */
export const HOUSE_ITEMS: NavItem[] = SUPER_ADMIN_HUBS[2].tabs;


/**
 * The sections a role sees, grouped by what the person is there to do rather
 * than by which part of the codebase a screen lives in. Profile and
 * notifications live on the avatar and the bell in the top bar.
 */
export function getNavSections(role?: UserRole): NavSection[] {
  const sections: NavSection[] = [youSection];
  const work = workSection(role);
  if (work) sections.push(work);
  return sections;
}

export const SOCIAL_LINKS = [
  {
    label: 'Instagram',
    href: 'https://www.instagram.com/kaziranga_iitm/',
    hover: 'hover:text-pink-400',
  },
  {
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/company/kaziranga-iitm/posts/?feedView=all',
    hover: 'hover:text-sky-400',
  },
  {
    label: 'YouTube',
    href: 'https://www.youtube.com/@KazirangaHouse',
    hover: 'hover:text-red-400',
  },
] as const;

import { BarChart3, FileText, CalendarPlus, ClipboardList, Globe, HeartHandshake, MapPin, Megaphone, PlusCircle, UserPlus, UsersRound, type LucideIcon } from 'lucide-react';
import type { UserProfile } from '@/types/portal';
import { canAnnounce } from '@/lib/portal/announcements';
import { can, canManageRoles, canOrganiseEvents, canUsePortalAdmin } from '@/lib/portal/permissions';
import { communityBySlug } from '@/lib/communities/communities';

export interface Shortcut {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  primary?: boolean;
}

/**
 * The jobs an organiser does most, in the order they do them, each one tap
 * from Home or the phone's Organise sheet. Same list in both places, so a
 * shortcut is learnt once.
 */
export function organiserShortcuts(user: Pick<UserProfile, 'role' | 'communitySlugs'> | null | undefined): Shortcut[] {
  if (!user || !canOrganiseEvents(user.role)) return [];
  const list: Shortcut[] = [
    { id: 'new', label: 'New event', href: '/admin/events/new', icon: PlusCircle, primary: true },
    { id: 'regs', label: 'Sign-ups', href: '/admin/registrations', icon: ClipboardList },
  ];
  if (canAnnounce(user)) list.push({ id: 'announce', label: 'Post announcement', href: '/admin/announcements', icon: Megaphone });

  // A community head goes straight to their own page; with two communities,
  // the first, and the page lets them switch.
  const own = user.role === 'COMMUNITY_HEAD' ? (user.communitySlugs ?? []).find((s) => communityBySlug(s)) : undefined;
  if (own) {
    const name = communityBySlug(own)?.name;
    list.push({ id: 'community', label: (user.communitySlugs ?? []).length > 1 ? 'Community pages' : `${name} page`, href: `/admin/community?c=${own}`, icon: UsersRound });
  }
  if (canUsePortalAdmin(user.role)) list.push({ id: 'insights', label: 'Numbers', href: '/admin/dashboard', icon: BarChart3 });
  return list;
}

export interface CreateAction {
  id: string;
  label: string;
  /** One line on what it adds, so the menu reads without guessing. */
  hint: string;
  href: string;
  icon: LucideIcon;
}

/**
 * What this person may add, for the round + button above the phone's tab
 * bar: only what their role allows, most used first, five at most (Hick).
 */
export function createActions(user: Pick<UserProfile, 'role' | 'communitySlugs'> | null | undefined): CreateAction[] {
  if (!user) return [];
  const role = user.role;
  const list: CreateAction[] = [];
  if (canOrganiseEvents(role)) list.push({ id: 'event', label: 'Event', hint: 'Open registrations in the portal', href: '/admin/events/new', icon: CalendarPlus });
  if (canOrganiseEvents(role)) list.push({ id: 'form', label: 'Form', hint: 'Sign-ups, RSVPs or feedback, instead of Google Forms', href: '/admin/forms?new=1', icon: FileText });
  if (canAnnounce(user)) list.push({ id: 'announcement', label: 'Announcement', hint: user.role === 'COMMUNITY_HEAD' ? 'Tell your community members' : 'Tell the house, a region or a community', href: '/admin/announcements', icon: Megaphone });
  if (canManageRoles(role)) list.push({ id: 'people', label: 'People', hint: 'Give someone a role', href: '/super-admin/roles', icon: UserPlus });
  if (can(role, 'meetups', 'create')) list.push({ id: 'meetup', label: 'Meetup', hint: 'Put a meetup on the website map', href: '/admin/content/meetups', icon: MapPin });
  // House admins thank contributors; other organisers add website sessions.
  if (canUsePortalAdmin(role) && (canManageRoles(role) || can(role, 'meetups', 'create'))) list.push({ id: 'contributor', label: 'Contributor', hint: 'Thank someone on the website', href: '/admin/contributors', icon: HeartHandshake });
  else if (can(role, 'events', 'create')) list.push({ id: 'session', label: 'Event on the website', hint: 'A session or result for the public events page', href: '/admin/content/events', icon: Globe });
  return list.slice(0, 5);
}

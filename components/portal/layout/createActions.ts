import { FileText, CalendarPlus, Globe, HeartHandshake, MapPin, Megaphone, UserPlus, type LucideIcon } from 'lucide-react';
import type { UserProfile } from '@/types/portal';
import { canAnnounce } from '@/lib/portal/announcements';
import { can, canManageRoles, canOrganiseEvents, canUsePortalAdmin } from '@/lib/portal/permissions';

export interface CreateAction {
  id: string;
  label: string;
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
  if (canOrganiseEvents(role)) list.push({ id: 'event', label: 'Event', href: '/admin/events/new', icon: CalendarPlus });
  if (canOrganiseEvents(role)) list.push({ id: 'form', label: 'Form', href: '/admin/forms?new=1', icon: FileText });
  if (canAnnounce(user)) list.push({ id: 'announcement', label: 'Announcement', href: '/admin/announcements', icon: Megaphone });
  if (canManageRoles(role)) list.push({ id: 'people', label: 'People', href: '/super-admin/roles', icon: UserPlus });
  if (can(role, 'meetups', 'create')) list.push({ id: 'meetup', label: 'Meetup', href: '/admin/content/meetups', icon: MapPin });
  // House admins thank contributors; other organisers add website sessions.
  if (canUsePortalAdmin(role) && (canManageRoles(role) || can(role, 'meetups', 'create'))) list.push({ id: 'contributor', label: 'Contributor', href: '/admin/contributors', icon: HeartHandshake });
  else if (can(role, 'events', 'create')) list.push({ id: 'session', label: 'Event on the website', href: '/admin/content/events', icon: Globe });
  return list.slice(0, 5);
}

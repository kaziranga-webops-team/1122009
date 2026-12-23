import { FileText, CalendarPlus, Globe, HeartHandshake, MapPin, Megaphone, UserPlus, type LucideIcon } from 'lucide-react';
import { KZ } from '@/components/portal/patterns/palette';
import type { UserProfile } from '@/types/portal';
import { canAnnounce } from '@/lib/portal/announcements';
import { can, canManageRoles, canOrganiseEvents, canUsePortalAdmin } from '@/lib/portal/permissions';

export interface CreateAction {
  id: string;
  label: string;
  href: string;
  icon: LucideIcon;
  /** The icon's own colour, so each thing is found by sight. */
  color: string;
}

/**
 * What this person may add, for the + above the phone's tab
 * bar: only what their role allows, most used first, six at most (Hick).
 */
export function createActions(user: Pick<UserProfile, 'role' | 'communitySlugs'> | null | undefined): CreateAction[] {
  if (!user) return [];
  const role = user.role;
  const list: CreateAction[] = [];
  if (canOrganiseEvents(role)) list.push({ id: 'event', label: 'Event', href: '/admin/events/new', icon: CalendarPlus, color: KZ.red });
  if (canOrganiseEvents(role)) list.push({ id: 'form', label: 'Form', href: '/admin/forms?new=1', icon: FileText, color: KZ.cobalt });
  if (canAnnounce(user)) list.push({ id: 'announcement', label: 'Announcement', href: '/admin/announcements', icon: Megaphone, color: KZ.brass });
  if (canManageRoles(role)) list.push({ id: 'people', label: 'People', href: '/super-admin/roles', icon: UserPlus, color: KZ.forest });
  if (can(role, 'meetups', 'create')) list.push({ id: 'meetup', label: 'Meetup', href: '/admin/content/meetups', icon: MapPin, color: KZ.terracotta });
  // House admins thank contributors; other organisers add website sessions.
  if (canUsePortalAdmin(role) && (canManageRoles(role) || can(role, 'meetups', 'create'))) list.push({ id: 'contributor', label: 'Contributor', href: '/admin/contributors', icon: HeartHandshake, color: '#7a2f6b' });
  else if (can(role, 'events', 'create')) list.push({ id: 'session', label: 'Website event', href: '/admin/content/events', icon: Globe, color: '#7a2f6b' });
  return list.slice(0, 6);
}

// ─────────────────────────────────────────────────────────────────────────────
// What an event organiser may see and do from the browser.
//
// Admins and RCs run every event. A community head runs only the events tagged
// with a community they lead. Row level security already limits what the
// database returns to the person's real role; the filter here also applies
// when someone is *viewing as* a community head, so the screens show what
// that role would see.
// ─────────────────────────────────────────────────────────────────────────────
import { canUsePortalAdmin } from '@/lib/portal/permissions';
import { listEvents } from '@/lib/portal/db/events';
import { listRegistrations } from '@/lib/portal/db/registrations';
import type { EventItem, Registration, UserProfile } from '@/types/portal';

type Organiser = Pick<UserProfile, 'role' | 'communitySlugs'>;

/**
 * The communities this person's event screens are limited to: `null` when
 * they see every event, a list (possibly empty) for a community head.
 */
export function organiserCommunities(user: Organiser | null | undefined): string[] | null {
  if (!user) return [];
  if (canUsePortalAdmin(user.role)) return null;
  if (user.role === 'COMMUNITY_HEAD') return user.communitySlugs ?? [];
  return [];
}

/** Events this organiser manages, or `null` when they manage none. */
export async function organiserEvents(user: Organiser | null | undefined): Promise<EventItem[] | null> {
  const slugs = organiserCommunities(user);
  if (slugs !== null && slugs.length === 0) return null;
  return listEvents({ communitySlugs: slugs });
}

/** Registrations this organiser may read, or `null` when they may read none. */
export async function organiserRegistrations(user: Organiser | null | undefined): Promise<Registration[] | null> {
  const slugs = organiserCommunities(user);
  if (slugs !== null && slugs.length === 0) return null;
  return listRegistrations({ communitySlugs: slugs });
}

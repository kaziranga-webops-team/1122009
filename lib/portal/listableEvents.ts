'use client';

// ─────────────────────────────────────────────────────────────────────────────
// Every event a member may list. Admins and RCs see every event, drafts
// included; everyone else sees published, closed and completed ones (row
// level security enforces the same; asking for the statuses keeps a "view
// as member" screen honest for an admin).
// ─────────────────────────────────────────────────────────────────────────────
import { listEvents, VISIBLE_STATUSES } from '@/lib/portal/db/events';
import { canUsePortalAdmin } from '@/lib/portal/permissions';
import type { EventItem, UserRole } from '@/types/portal';

export const MEMBER_VISIBLE_STATUSES: string[] = [...VISIBLE_STATUSES];

export async function getListableEvents(role: UserRole | undefined): Promise<EventItem[]> {
  return listEvents({ visibleOnly: !canUsePortalAdmin(role) });
}

'use client';

// ─────────────────────────────────────────────────────────────────────────────
// Every event a member may list, read the way the Firestore rules allow.
//
// The rules let admins and RCs read any event, but everyone else only events
// that are PUBLISHED, CLOSED or COMPLETED. Rules are not filters: a query that
// could return a draft is refused outright, so members must ask for those
// statuses explicitly. Admins and RCs get the whole collection group.
// ─────────────────────────────────────────────────────────────────────────────
import { collection, getDocs, query, where, type QueryDocumentSnapshot } from 'firebase/firestore';
import { db } from '@/lib/core/firebase';
import { DEFAULT_TENURE_ID, getAllEventsGroupRef, getMainEventsCollectionRef } from '@/lib/portal/firebase/paths';
import { canUsePortalAdmin } from '@/lib/portal/permissions';
import type { UserRole } from '@/types/portal';

export const MEMBER_VISIBLE_STATUSES = ['PUBLISHED', 'CLOSED', 'COMPLETED'];

export async function getListableEventDocs(role: UserRole | undefined): Promise<QueryDocumentSnapshot[]> {
  if (canUsePortalAdmin(role)) return (await getDocs(getAllEventsGroupRef())).docs;
  // This tenure's festivals, then each festival's visible events, all at once.
  const mains = await getDocs(getMainEventsCollectionRef(DEFAULT_TENURE_ID));
  const snaps = await Promise.all(
    mains.docs.map((m) =>
      getDocs(query(collection(db, `tenures/${DEFAULT_TENURE_ID}/mainEvents/${m.id}/events`), where('status', 'in', MEMBER_VISIBLE_STATUSES)))
    )
  );
  return snaps.flatMap((s) => s.docs);
}

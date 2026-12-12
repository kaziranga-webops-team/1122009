'use client';

import { useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { can, type ContentResource } from '@/lib/portal/permissions';
import type { ContentRow } from '@/lib/portal/contentClient';

/** What the signed-in person may do to this table and to each of its rows. */
export function useContentPermissions(resource: ContentResource) {
  const { user } = useAuth();

  // An RC may only touch the council row linked to their profile, so the
  // ownership context is the same one the server will re-check.
  const ctxFor = useCallback(
    (row?: ContentRow) =>
      resource === 'council_members' ? { rowId: row?.id ?? null, ownRowId: user?.councilMemberId ?? null } : {},
    [resource, user?.councilMemberId]
  );

  const mayCreate = can(user?.role, resource, 'create', ctxFor());
  const mayEdit = useCallback((row: ContentRow) => can(user?.role, resource, 'update', ctxFor(row)), [ctxFor, resource, user?.role]);
  const mayDelete = useCallback((row: ContentRow) => can(user?.role, resource, 'delete', ctxFor(row)), [ctxFor, resource, user?.role]);

  return { mayCreate, mayEdit, mayDelete };
}

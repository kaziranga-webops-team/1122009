'use client';

import { useCallback, useEffect, useState } from 'react';
import { isMockMode } from '@/lib/core/firebase';
import type { ContentResource } from '@/lib/portal/permissions';
import { listContent, type ContentRow } from '@/lib/portal/contentClient';

/** One table's rows, loaded (and searched) through the content API. */
export function useContentRows(resource: ContentResource) {
  const [rows, setRows] = useState<ContentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  /** `quiet` keeps the list on screen while it refreshes (after a save). */
  const load = useCallback(
    async (quiet = false) => {
      // Demo mode has no Firebase session, so there is no ID token to send and
      // every call would come back 401. Say that plainly instead.
      if (isMockMode) {
        setLoading(false);
        setLoadError(
          'Demo mode is on, so there is no signed-in account to authorise changes. Set NEXT_PUBLIC_USE_MOCK_FIREBASE=false and sign in to edit website content.'
        );
        return;
      }
      if (!quiet) setLoading(true);
      setLoadError(null);
      try {
        const res = await listContent(resource, { q: query });
        setRows(res.rows);
      } catch (e) {
        setLoadError(e instanceof Error ? e.message : 'Could not load this list.');
      } finally {
        setLoading(false);
      }
    },
    [resource, query]
  );

  useEffect(() => {
    void load();
  }, [load]);

  return { rows, setRows, loading, loadError, query, setQuery, load };
}

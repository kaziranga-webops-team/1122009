import type { SupabaseClient } from '@supabase/supabase-js';

/** Someone registered while the event was being deleted, so the database kept it. */
export class RegisteredMeanwhile extends Error {}

/**
 * Deletes an event for good, with everything tied to it (server only; the
 * caller checks who is asking). The database refuses to delete an event that
 * has registrations, cancelled ones included, so those go first; their team
 * invitations go with them. Sub-events go with their event, and notices that
 * open one of these events go last, so no one is sent to a missing page.
 * Returns the event's name and how many registrations went, or null when there
 * is no such event.
 */
export async function removeEvent(db: SupabaseClient, id: string): Promise<{ name: string; registrations: number } | null> {
  const { data: event, error } = await db.from('house_events').select('id, name, slug, main_event_id').eq('id', id).maybeSingle();
  if (error) throw error;
  if (!event) return null;

  const all = [event];
  for (let parents = [id]; parents.length; ) {
    const { data, error: e } = await db.from('house_events').select('id, name, slug, main_event_id').in('parent_event_id', parents);
    if (e) throw e;
    const children = (data ?? []).filter((c) => !all.some((x) => x.id === c.id));
    all.push(...children);
    parents = children.map((c) => c.id);
  }
  const ids = all.map((e) => e.id);

  let registrations = 0;
  for (const column of ['event_id', 'sub_event_id']) {
    const { count, error: e } = await db.from('registrations').delete({ count: 'exact' }).in(column, ids);
    if (e) throw e;
    registrations += count ?? 0;
  }

  const { error: e } = await db.from('house_events').delete().eq('id', id);
  if (e?.code === '23503') throw new RegisteredMeanwhile();
  if (e) throw e;

  const links = all.flatMap((x) => [x.id, x.slug].filter(Boolean).map((key) => `/dashboard/events/${x.main_event_id}/subevents/${key}`));
  const { error: noticeError } = await db.from('notifications').delete().in('link_url', links);
  if (noticeError) console.error('[events] old notices not removed', noticeError);

  return { name: String(event.name || 'Event'), registrations };
}

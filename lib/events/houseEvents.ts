import { adminConfigError, supabaseAdmin } from '@/lib/supabase/admin';
import { EVENT, fromRow } from '@/lib/portal/db/map';
import type { EventItem } from '@/types/portal';

/** A portal event as the public site shows it. */
export interface HouseEvent {
  id: string;
  name: string;
  status: string;
  startDateTime: string | null;
  registrationDeadline: string | null;
  coverImageUrl: string | null;
  description: string;
  winner: string | null;
  runnerUp1: string | null;
  runnerUp2: string | null;
  href: string;
}

/**
 * The portal's events, for the public site (server only): published and
 * completed ones, and only what a card needs. Signing up still happens in the
 * portal.
 */
export async function getHouseEvents(): Promise<HouseEvent[]> {
  if (adminConfigError()) return [];
  // Internal events (show_on_website false) are for the portal only.
  const { data, error } = await supabaseAdmin()
    .from('house_events')
    .select('*')
    .in('status', ['PUBLISHED', 'COMPLETED'])
    .eq('show_on_website', true);
  if (error) throw error;
  return (data ?? [])
    .map((row) => fromRow<EventItem>(EVENT, row))
    .map((d) => ({
      id: d.id,
      name: String(d.name || ''),
      status: String(d.status),
      startDateTime: d.startDateTime ?? null,
      registrationDeadline: d.registrationDeadline ?? null,
      coverImageUrl: d.coverImageUrl ?? null,
      // Plain text, trimmed: the card shows a few lines, the pop-up the rest.
      description: String(d.description || '')
        .replace(/<\/(p|li|h\d)>/gi, '\n')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<[^>]*>/g, '')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/\n{3,}/g, '\n\n')
        .trim()
        .slice(0, 1200),
      winner: d.winner ?? null,
      runnerUp1: d.runnerUp1 ?? null,
      runnerUp2: d.runnerUp2 ?? null,
      href: `/dashboard/events/${d.mainEventId}/subevents/${d.slug || d.id}`,
    }))
    .filter((r) => r.name);
}

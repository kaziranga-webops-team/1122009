import { NextResponse } from 'next/server';
import { adminConfigError, supabaseAdmin } from '@/lib/supabase/admin';
import { EVENT, fromRow } from '@/lib/portal/db/map';
import type { EventItem } from '@/types/portal';

export const revalidate = 300;

/**
 * The portal's events, for the public site: published and completed ones
 * only, and only what a card needs. Signing up still happens in the portal.
 * Cached for five minutes, so visitors never cost a database read each.
 */
export async function GET() {
  if (adminConfigError()) return NextResponse.json([]);
  try {
    // Internal events (show_on_website false) are for the portal only.
    const { data, error } = await supabaseAdmin()
      .from('house_events')
      .select('*')
      .in('status', ['PUBLISHED', 'COMPLETED'])
      .eq('show_on_website', true);
    if (error) throw error;
    const rows = (data ?? [])
      .map((row) => fromRow<EventItem>(EVENT, row))
      .map((d) => ({
        id: d.id,
        name: String(d.name || ''),
        status: String(d.status),
        category: d.category ?? null,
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
    return NextResponse.json(rows);
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}

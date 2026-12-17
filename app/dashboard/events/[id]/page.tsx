import { redirect } from 'next/navigation';
import { festivalHref, isFestival } from '@/lib/portal/festivals';

/**
 * Festivals no longer have a page of their own: an old festival link opens
 * the Events page narrowed to that festival (see lib/portal/festivals.ts).
 */
export default async function OldFestivalLink({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(isFestival(id) ? festivalHref(id) : '/dashboard/events');
}

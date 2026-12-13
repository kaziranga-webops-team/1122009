'use client';
export const dynamic = 'force-dynamic';

import { useParams } from 'next/navigation';
import { EventHub } from '@/components/portal/admin/event-hub/EventHub';

export default function AdminEventPage() {
  const { id } = useParams<{ id: string }>();
  return <EventHub eventId={id} />;
}

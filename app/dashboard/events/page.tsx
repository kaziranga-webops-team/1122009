'use client';
export const dynamic = 'force-dynamic';

import { Suspense } from 'react';
import { MemberEvents } from '@/components/portal/events/member-events/MemberEvents';

// MemberEvents reads ?festival= from the address, which needs a Suspense boundary.
export default function EventsPage() {
  return (
    <Suspense>
      <MemberEvents />
    </Suspense>
  );
}

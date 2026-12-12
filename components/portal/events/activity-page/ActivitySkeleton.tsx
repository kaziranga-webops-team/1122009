import React from 'react';
import { Skeleton } from '@/components/portal/ui/Skeleton';

/** The activity page's shape while it loads: poster, title block, then the body. */
export function ActivitySkeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-10">
      <div className="grid gap-8 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <Skeleton className="aspect-[16/10] w-full rounded-md md:aspect-[4/5]" />
        <div className="space-y-4 self-end">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      </div>
      <Skeleton className="h-64 w-full rounded-xl" />
    </div>
  );
}

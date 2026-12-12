import React from 'react';
import { cn } from '@/lib/core/utils';

/** Warm paper with a slow light sweep (transform only; still under reduced motion). */
export const Skeleton: React.FC<{ className?: string }> = ({ className }) => (
  <div className={cn('ed-skeleton rounded-md', className)} aria-hidden />
);

export const EventCardSkeleton: React.FC = () => (
  <div className="rounded-[0.7rem] bg-surface-raised border border-hairline-strong/80 overflow-hidden">
    <Skeleton className="h-48 w-full rounded-none" />
    <div className="p-5 space-y-3">
      <Skeleton className="h-3 w-20" />
      <Skeleton className="h-6 w-4/5" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-2/3" />
      <div className="pt-4 mt-1 border-t border-dashed border-hairline-strong flex items-center justify-between">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-9 w-28" />
      </div>
    </div>
  </div>
);

export const RowSkeleton: React.FC = () => (
  <div className="flex items-center gap-4 p-4 rounded-[0.6rem] border border-hairline bg-surface-raised">
    <Skeleton className="w-11 h-11 rounded-full shrink-0" />
    <div className="flex-1 space-y-2">
      <Skeleton className="h-4 w-1/3" />
      <Skeleton className="h-3 w-1/2" />
    </div>
    <Skeleton className="h-8 w-20 shrink-0" />
  </div>
);

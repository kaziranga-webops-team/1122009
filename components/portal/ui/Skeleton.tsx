import React from 'react';
import { cn } from '@/lib/core/utils';

/** Warm paper with a slow light sweep (transform only; still under reduced motion). */
export const Skeleton: React.FC<{ className?: string }> = ({ className }) => (
  <div className={cn('ed-skeleton rounded-md', className)} aria-hidden />
);

export const RowSkeleton: React.FC = () => (
  <div className="flex items-center gap-4 p-4 rounded-[0.6rem] border border-hairline bg-surface-raised">
    <Skeleton className="w-11 h-11 rounded-[10px] shrink-0" />
    <div className="flex-1 space-y-2">
      <Skeleton className="h-4 w-1/3" />
      <Skeleton className="h-3 w-1/2" />
    </div>
    <Skeleton className="h-8 w-20 shrink-0" />
  </div>
);

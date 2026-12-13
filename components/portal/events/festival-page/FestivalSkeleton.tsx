import { EventCardSkeleton } from '@/components/portal/ui/Skeleton';

export function FestivalSkeleton() {
  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      <div className="h-72 sm:h-96 rounded-3xl bg-surface-sunken animate-pulse" />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        <EventCardSkeleton />
        <EventCardSkeleton />
        <EventCardSkeleton />
      </div>
    </div>
  );
}

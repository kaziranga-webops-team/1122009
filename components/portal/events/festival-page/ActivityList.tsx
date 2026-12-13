'use client';

import type { EventItem } from '@/types/portal';
import { EventCard } from '@/components/portal/events/EventCard';
import { Button } from '@/components/portal/ui/Button';
import { EmptyState } from '@/components/portal/ui/EmptyState';
import { Stagger, StaggerItem } from '@/components/portal/ui/Motion';
import { CalendarX2, AlertTriangle } from 'lucide-react';

interface ActivityListProps {
  error: string | null;
  events: EventItem[];
  hasFilters: boolean;
  registeredEventIds: Set<string>;
  onRegisterClick: (event: EventItem) => void;
  onClearFilters: () => void;
}

/** The festival's activities as cards, or why there are none to show. */
export function ActivityList({
  error,
  events,
  hasFilters,
  registeredEventIds,
  onRegisterClick,
  onClearFilters,
}: ActivityListProps) {
  return error ? (
    <div
      role="alert"
      className="p-6 rounded-2xl border border-signal-danger/25 bg-signal-danger/10 space-y-2"
    >
      <h3 className="inline-flex items-center gap-2 font-display font-bold text-title-sm text-signal-danger">
        <AlertTriangle className="w-4 h-4" aria-hidden />
        Could not load activities
      </h3>
      <p className="text-caption font-mono text-signal-danger/90 break-all">{error}</p>
      <p className="text-micro text-ink-muted">
        A permissions error usually means the Firestore security rules still need to be
        deployed.
      </p>
    </div>
  ) : events.length === 0 ? (
    <EmptyState
      icon={<CalendarX2 />}
      title={hasFilters ? 'Nothing matches those filters' : 'No activities scheduled'}
      description={
        hasFilters
          ? 'Try a different category or status to see more of this festival.'
          : 'Activities for this festival have not been published yet.'
      }
      action={
        hasFilters && (
          <Button variant="secondary" onClick={onClearFilters}>
            Clear filters
          </Button>
        )
      }
    />
  ) : (
    <Stagger className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
      {events.map((evt) => (
        <StaggerItem key={evt.id} className="h-full">
          <EventCard
            event={evt}
            isRegistered={registeredEventIds.has(evt.id)}
            onRegisterClick={onRegisterClick}
          />
        </StaggerItem>
      ))}
    </Stagger>
  );
}

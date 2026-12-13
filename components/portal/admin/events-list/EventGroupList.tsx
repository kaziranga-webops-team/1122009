'use client';

import { useState } from 'react';
import Link from 'next/link';
import { communityBySlug } from '@/lib/communities/communities';
import { Button } from '@/components/portal/ui/Button';
import { EmptyState } from '@/components/portal/ui/EmptyState';
import { RowSkeleton } from '@/components/portal/ui/Skeleton';
import { Stagger, StaggerItem } from '@/components/portal/ui/Motion';
import { AdminEventRow } from '@/components/portal/admin/AdminEventRow';
import { cn } from '@/lib/core/utils';
import { PlusCircle, CalendarX2, ChevronDown } from 'lucide-react';
import type { EventGroupBucket } from './types';

interface EventGroupListProps {
  loading: boolean;
  groups: EventGroupBucket[];
  /** True when there are no events at all, not just none matching the filters. */
  noEvents: boolean;
  onStatusChange: (eventId: string, newStatus: string) => void;
  onDelete?: (eventId: string) => void;
}

/** Events grouped under their festival; each group folds away from its heading. */
export function EventGroupList({ loading, groups, noEvents, onStatusChange, onDelete }: EventGroupListProps) {
  /** Groups start expanded; ids land here only once explicitly collapsed. */
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());

  const toggleGroup = (groupId: string) => {
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(groupId)) next.delete(groupId);
      else next.add(groupId);
      return next;
    });
  };

  return loading ? (
    <div className="space-y-3">
      <RowSkeleton />
      <RowSkeleton />
      <RowSkeleton />
    </div>
  ) : groups.length === 0 ? (
    <EmptyState
      icon={<CalendarX2 />}
      title={noEvents ? 'No events yet' : 'Nothing matches these filters'}
      description={
        noEvents
          ? 'Create an event to start taking registrations.'
          : 'Try a different festival or status.'
      }
      action={
        <Link href="/admin/events/new">
          <Button variant="primary" leftIcon={<PlusCircle className="w-4 h-4" />}>
            Create event
          </Button>
        </Link>
      }
    />
  ) : (
    <div className="space-y-8">
      {groups.map((group) => {
        const isOpen = !collapsedGroups.has(group.id);
        return (
          <section key={group.id} className="space-y-4">
            <button
              type="button"
              onClick={() => toggleGroup(group.id)}
              aria-expanded={isOpen}
              className="w-full group flex items-center justify-between gap-4 pb-3 border-b border-hairline text-left"
            >
              <span className="flex items-baseline gap-3 min-w-0">
                <span className="font-display font-extrabold text-title-lg text-ink truncate">
                  {group.label}
                </span>
                <span className="text-caption text-ink-faint nums shrink-0">
                  {group.items.length}
                </span>
              </span>
              <ChevronDown
                className={cn(
                  'w-5 h-5 shrink-0 text-ink-faint transition-transform duration-300 ease-editorial group-hover:text-ink',
                  isOpen ? 'rotate-0' : '-rotate-90',
                )}
                aria-hidden
              />
            </button>

            {isOpen && (
              <Stagger className="space-y-3">
                {group.items.map((evt) => (
                  <StaggerItem key={evt.id}>
                    <AdminEventRow
                      event={evt}
                      onStatusChange={onStatusChange}
                      onDelete={onDelete}
                      communityName={evt.communitySlug ? communityBySlug(evt.communitySlug)?.name : undefined}
                    />
                  </StaggerItem>
                ))}
              </Stagger>
            )}
          </section>
        );
      })}
    </div>
  );
}

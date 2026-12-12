'use client';

import { Registration, EventItem } from '@/types/portal';
import { Stagger, StaggerItem } from '@/components/portal/ui/Motion';
import { RegistrationCard } from '@/components/portal/events/RegistrationCard';
import { cn } from '@/lib/core/utils';
import { ChevronDown } from 'lucide-react';
import type { TicketGroup } from './types';

interface TicketGroupsProps {
  groups: TicketGroup[];
  /** Groups start expanded; ids land here only once explicitly collapsed. */
  collapsedGroups: Set<string>;
  toggleGroup: (groupId: string) => void;
  eventsMap: Record<string, EventItem>;
  onEdit: (reg: Registration) => void;
  handleCancelRegistration: (registrationId: string) => void;
  openSubmissionModal: (reg: Registration) => void;
}

/** The "Cards" view: one collapsible section of ticket cards per festival. */
export function TicketGroups({
  groups,
  collapsedGroups,
  toggleGroup,
  eventsMap,
  onEdit,
  handleCancelRegistration,
  openSubmissionModal,
}: TicketGroupsProps) {
  return (
    <div className="space-y-10">
      {groups.map((group) => {
        const isOpen = !collapsedGroups.has(group.id);

        return (
          <section key={group.id} className="space-y-5">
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
                  'w-5 h-5 shrink-0 text-ink-faint transition-transform duration-300 ease-editorial',
                  'group-hover:text-ink',
                  isOpen ? 'rotate-0' : '-rotate-90'
                )}
                aria-hidden
              />
            </button>

            {isOpen && (
              <Stagger className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {group.items.map((reg) => (
                  <StaggerItem key={reg.id} className="h-full">
                    <RegistrationCard
                      registration={reg}
                      event={eventsMap[reg.eventId]}
                      onEdit={onEdit}
                      onCancel={handleCancelRegistration}
                      onOpenSubmission={openSubmissionModal}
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

'use client';

import Link from 'next/link';
import { SectionHeading } from '@/components/portal/ui/Section';
import { cn } from '@/lib/core/utils';
import { ArrowRight, LayoutGrid, CalendarDays } from 'lucide-react';
import type { TicketViewMode } from './types';

interface TicketsHeaderProps {
  viewMode: TicketViewMode;
  setViewMode: (mode: TicketViewMode) => void;
}

/** Page title with the cards / timeline switch and the way back to events. */
export function TicketsHeader({ viewMode, setViewMode }: TicketsHeaderProps) {
  return (
    <SectionHeading
      title="My registrations"
      size="lg"
      as="h1"
      actions={
        <div className="flex flex-wrap items-center gap-3">
          <div
            className="inline-flex p-1 rounded-[12px] bg-surface-sunken border border-hairline"
            role="group"
            aria-label="View layout"
          >
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={cn(
                'inline-flex min-h-9 items-center gap-1.5 px-3 py-1.5 rounded-[8px] text-caption font-display font-semibold transition-all',
                viewMode === 'cards'
                  ? 'bg-surface-raised text-ink shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              )}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Cards</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('agenda')}
              className={cn(
                'inline-flex min-h-9 items-center gap-1.5 px-3 py-1.5 rounded-[8px] text-caption font-display font-semibold transition-all',
                viewMode === 'agenda'
                  ? 'bg-surface-raised text-ink shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              )}
            >
              <CalendarDays className="w-3.5 h-3.5" />
              <span>Timeline</span>
            </button>
          </div>

          {/* A plain link: the screen's main job is your tickets, not finding more. */}
          <Link
            href="/dashboard/events"
            className="inline-flex h-11 items-center gap-1 text-[0.875rem] font-semibold text-brand hover:underline underline-offset-4"
          >
            Find events <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      }
    />
  );
}

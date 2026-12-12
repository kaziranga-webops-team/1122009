'use client';

import Link from 'next/link';
import { Button } from '@/components/portal/ui/Button';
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
            className="inline-flex p-1 rounded-xl bg-surface-sunken border border-hairline"
            role="group"
            aria-label="View layout"
          >
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-caption font-display font-semibold transition-all',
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
                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-caption font-display font-semibold transition-all',
                viewMode === 'agenda'
                  ? 'bg-surface-raised text-ink shadow-sm'
                  : 'text-ink-muted hover:text-ink'
              )}
            >
              <CalendarDays className="w-3.5 h-3.5" />
              <span>Timeline</span>
            </button>
          </div>

          <Link href="/dashboard/events">
            <Button variant="secondary" size="md" rightIcon={<ArrowRight className="w-4 h-4" />}>
              Find events
            </Button>
          </Link>
        </div>
      }
    />
  );
}

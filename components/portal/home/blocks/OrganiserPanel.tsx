'use client';

import React from 'react';
import { cn } from '@/lib/core/utils';
import type { EventItem } from '@/types/portal';
import { BlockHeader } from './BlockHeader';

export interface OrganiserStats {
  drafts: number;
  open: number;
  closingSoon: number;
  signUps: number;
}

export function organiserStats(events: EventItem[], now = Date.now()): OrganiserStats {
  const soon = now + 3 * 86400000;
  let drafts = 0;
  let open = 0;
  let closingSoon = 0;
  let signUps = 0;
  for (const e of events) {
    if (e.status === 'DRAFT') drafts++;
    const deadline = new Date(e.registrationDeadline || e.startDateTime).getTime();
    if (e.status === 'PUBLISHED' && deadline > now) {
      open++;
      if (deadline <= soon) closingSoon++;
      signUps += Number(e.currentRegistrationCount) || 0;
    }
  }
  return { drafts, open, closingSoon, signUps };
}

export const OrganiserPanel: React.FC<{ stats: OrganiserStats; scopeLabel: string; loading: boolean }> = ({
  stats,
  scopeLabel,
  loading,
}) => {
  const items = [
    { label: 'Open now', value: stats.open },
    { label: 'Closing in 3 days', value: stats.closingSoon, warn: stats.closingSoon > 0 },
    { label: 'Drafts', value: stats.drafts },
    { label: 'Sign-ups on open events', value: stats.signUps },
  ];
  return (
    <section aria-label="Your events">
      <BlockHeader title={scopeLabel} href="/admin/events" linkLabel="Manage" />
      <dl className="grid grid-cols-2 lg:grid-cols-4 rounded-[18px] bg-surface-raised border border-hairline shadow-e-1 divide-x divide-y lg:divide-y-0 divide-hairline overflow-hidden">
        {items.map((it) => (
          <div key={it.label} className="p-4">
            <dt className="text-[0.8125rem] text-ink-muted">{it.label}</dt>
            <dd className={cn('mt-1 font-display font-extrabold text-[1.5rem] nums', it.warn ? 'text-signal-warn' : 'text-ink')}>
              {loading ? '–' : it.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
};

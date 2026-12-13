'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/core/utils';
import { DISPLAY, MONO, PRINT_SHADOW, SIGN } from '@/components/portal/fx/shared';
import { KolamRule } from '@/components/portal/fx/ornament/KolamRule';
import { WeaveBand } from '@/components/portal/fx/ornament/WeaveBand';
import { PAPER } from './constants';
import type { RegistrationReceiptProps } from './types';

function Row({ k, v, wide }: { k: string; v: ReactNode; wide?: boolean }) {
  return (
    <div className={cn('min-w-0', wide && 'col-span-2')}>
      <dt className={cn(SIGN, 'text-[0.58rem] opacity-60')}>{k}</dt>
      <dd className={cn(MONO, 'truncate text-[0.82rem] leading-tight')}>{v}</dd>
    </div>
  );
}

/** The main ticket: woven trims, journey rows and the barcode. */
export function TicketMain({
  event,
  member,
  team,
  registrationId,
  shortId,
  barcode,
}: Pick<RegistrationReceiptProps, 'event' | 'member' | 'team' | 'registrationId'> & {
  shortId: string;
  barcode: { w: number; gap: number }[];
}) {
  return (
    <div
      className="relative overflow-hidden text-[var(--kz-ink,#1c130c)]"
      style={{
        background: PAPER,
        boxShadow: PRINT_SHADOW,
      }}
    >
      <WeaveBand kind="mekhela" thickness={14} />
      <span className="absolute inset-y-0 left-0 top-[14px]">
        <WeaveBand kind="gamosa" vertical thickness={8} className="h-full" />
      </span>
      <span className="absolute inset-y-0 right-0 top-[14px]">
        <WeaveBand kind="gamosa" vertical thickness={8} className="h-full" />
      </span>

      <div className="relative px-6 pb-4 pt-3">
        <div className="flex items-center justify-between gap-3">
          <span className={cn(SIGN, 'text-[0.6rem] opacity-70')}>Kaziranga House Railway</span>
          <span className={cn(MONO, 'text-[0.66rem] opacity-70')}>No. {shortId}</span>
        </div>
        <p className={cn(DISPLAY, 'mt-1 text-[1.2rem] leading-[1.15]')}>{event.name}</p>

        <KolamRule className="my-2 text-[var(--kz-brass,#9c5d14)]" />

        <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5">
          <Row k="From" v={member.region || 'Home station'} />
          <Row k="To" v={event.venue} />
          <Row k="Date" v={event.date} />
          <Row k="PNR" v={registrationId.slice(0, 10).toUpperCase()} />
          <Row k="Passenger" v={member.name} wide />
          {team && (
            <Row
              k={`Team · ${team.members.length} ${team.members.length === 1 ? 'member' : 'members'}`}
              v={
                <>
                  {team.name}
                  {team.members.length > 0 && (
                    <span className="block truncate text-[0.72rem] opacity-70">{team.members.join(', ')}</span>
                  )}
                </>
              }
              wide
            />
          )}
        </dl>

        {/* barcode */}
        <div className="mt-3 flex h-7 items-stretch overflow-hidden" aria-hidden="true">
          {barcode.map((b, i) => (
            <span key={i} style={{ width: b.w, marginRight: b.gap, background: 'var(--kz-ink,#1c130c)' }} />
          ))}
        </div>
        <p className={cn(MONO, 'mt-1 text-[0.6rem] tracking-[0.3em] opacity-70')}>{registrationId.toUpperCase()}</p>
      </div>
    </div>
  );
}

'use client';

import { cn } from '@/lib/core/utils';
import { BODY, MONO, SIGN } from '@/components/portal/fx/shared';
import { RangoliMedallion } from '@/components/portal/fx/ornament/RangoliMedallion';
import { WeaveBand } from '@/components/portal/fx/ornament/WeaveBand';
import { QrGrid } from './QrGrid';
import type { AccountCardUser } from './types';

/** The paper side of the pass: QR-style grid, email, programme and the "if found" line. */
export function PassBack({ user, memberNo, flipped }: { user: AccountCardUser; memberNo: string; flipped: boolean }) {
  const face = 'absolute inset-0 overflow-hidden rounded-[10px]';

  return (
    <div
      className={cn(face, 'text-[var(--kz-ink,#1c130c)]')}
      style={{
        background: '#fbf3df',
        transform: 'rotateY(180deg)',
        backfaceVisibility: 'hidden',
        WebkitBackfaceVisibility: 'hidden',
      }}
      aria-hidden={!flipped || undefined}
    >
      <RangoliMedallion size={220} mono className="absolute -right-16 -top-12 text-[var(--kz-brass,#9c5d14)] opacity-15" />
      <WeaveBand kind="gamosa" thickness={10} />
      <div className="relative flex h-[calc(100%-10px)] gap-3 p-3.5">
        <div className="flex flex-col items-center gap-1">
          <QrGrid seed={user.uid ?? user.email ?? user.name} />
          <span className={cn(MONO, 'text-[0.6rem]')}>{memberNo}</span>
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <p className={cn(SIGN, 'text-[0.55rem] opacity-70')}>Holder</p>
          <p className={cn(BODY, 'truncate text-[0.85rem] font-semibold')}>{user.email ?? user.name}</p>
          {(user.programme || user.term) && (
            <div className="mt-1.5 flex items-baseline gap-3">
              {user.programme && (
                <div className="min-w-0 flex-1">
                  <p className={cn(SIGN, 'text-[0.55rem] opacity-70')}>Programme</p>
                  <p className={cn(BODY, 'truncate text-[0.8rem]')}>{user.programme}</p>
                </div>
              )}
              {user.term && (
                <div className="shrink-0">
                  <p className={cn(SIGN, 'text-[0.55rem] opacity-70')}>Term</p>
                  <p className={cn(BODY, 'text-[0.8rem]')}>{user.term}</p>
                </div>
              )}
            </div>
          )}
          <p className={cn(BODY, 'mt-auto text-[0.66rem] leading-snug opacity-70')}>
            This pass belongs to the holder named on the front. If found, please return it to Kaziranga House.
          </p>
        </div>
      </div>
    </div>
  );
}

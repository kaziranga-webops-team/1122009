'use client';

import { cn } from '@/lib/core/utils';
import { KZ, SIGN } from '@/components/portal/fx/shared';
import { Rivets } from '@/components/portal/fx/ornament/Rivets';

/** The brass booking-office printer the ticket feeds out of. `printed` turns its lamp green. */
export function PrinterHead({ printed }: { printed: boolean }) {
  return (
    <div
      className="relative z-10 h-[72px] rounded-t-[14px] rounded-b-[6px] px-5 pt-3"
      style={{
        background: `linear-gradient(180deg, ${KZ.brassLight} 0%, ${KZ.brass} 100%)`,
        boxShadow: 'inset 0 2px 0 rgb(255 255 255 / 0.35), inset 0 -3px 0 rgb(0 0 0 / 0.25), 0 14px 30px -14px rgb(0 0 0 / 0.6)',
      }}
    >
      <Rivets inset={7} />
      <div className="flex items-center justify-between">
        <span className={cn(SIGN, 'text-[0.6rem] text-[var(--kz-ink,#1c130c)] opacity-80')}>
          Booking office · Kaziranga House
        </span>
        <span
          aria-hidden="true"
          className="h-2.5 w-2.5 rounded-full transition-colors duration-300"
          style={{
            background: printed ? '#3ddc84' : KZ.red,
            boxShadow: `0 0 6px ${printed ? '#3ddc84' : '#ff4d5e'}`,
          }}
        />
      </div>
      {/* slot */}
      <span
        aria-hidden="true"
        className="absolute inset-x-6 bottom-3 h-2 rounded-full bg-[var(--kz-ink,#1c130c)]"
        style={{ boxShadow: 'inset 0 2px 3px rgb(0 0 0 / 0.8)' }}
      />
    </div>
  );
}

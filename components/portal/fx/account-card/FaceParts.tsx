'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/core/utils';
import { DISPLAY, SIGN } from '@/components/portal/fx/shared';
import type { AccountCardUser } from './types';
import { initials } from './utils';

/* Small building blocks shared by every face of the pass. */

export function Fact({ k, v }: { k: string; v: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className={cn(SIGN, 'text-[0.55rem] opacity-70')}>{k}</dt>
      <dd className={cn(SIGN, 'truncate text-[0.74rem]')}>{v}</dd>
    </div>
  );
}

/** The holder's photo, always a plain circle. */
export function Portrait({ user, ring, size = 68 }: { user: AccountCardUser; ring: string; size?: number }) {
  return (
    <span
      className="grid shrink-0 place-items-center overflow-hidden rounded-full bg-[var(--kz-cream,#f5e9cf)]"
      style={{ width: size, height: size, boxShadow: `0 0 0 2px ${ring}, 0 8px 18px -8px rgba(0,0,0,0.6)` }}
    >
      {user.avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={user.avatarUrl} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" width={size} height={size} />
      ) : (
        <span className={cn(DISPLAY, 'text-[1.4rem] leading-none text-[var(--kz-ink,#1c130c)]')}>{initials(user.name)}</span>
      )}
    </span>
  );
}

/** Fine engraved rings, like the guilloche on a banknote. */
export function Guilloche({ color }: { color: string }) {
  return (
    <svg aria-hidden viewBox="0 0 200 200" className="pointer-events-none absolute -right-16 -top-20 h-[150%] opacity-[0.22]">
      {Array.from({ length: 18 }, (_, i) => (
        <ellipse key={i} cx="100" cy="100" rx={30 + i * 4} ry={18 + i * 4.6} fill="none" stroke={color} strokeWidth="0.45" transform={`rotate(${i * 10} 100 100)`} />
      ))}
    </svg>
  );
}

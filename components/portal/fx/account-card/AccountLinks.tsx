'use client';

import Link from 'next/link';
import { cn } from '@/lib/core/utils';
import { BODY } from '@/components/portal/fx/shared';
import type { AccountLink } from './types';

/** The account menu under the pass (the profile-dropdown pattern). */
export function AccountLinks({ links }: { links: AccountLink[] }) {
  return (
    <ul className="mt-3 overflow-hidden rounded-[8px] border border-hairline bg-surface-raised" role="list">
      {links.map((l, i) => {
        const cls = cn(
          BODY,
          'flex min-h-11 w-full items-center gap-3 px-3.5 text-left text-[0.9rem] transition-colors hover:bg-surface-sunken focus-visible:bg-surface-sunken focus-visible:outline-none',
          l.danger ? 'text-[var(--kz-red,#c8102e)] dark:text-[#ff7a85]' : 'text-ink'
        );
        const inner = (
          <>
            {l.icon && <span className="grid w-5 shrink-0 place-items-center opacity-80">{l.icon}</span>}
            <span className="truncate">{l.label}</span>
          </>
        );
        return (
          <li key={i} className={cn(i > 0 && 'border-t border-dotted border-hairline')}>
            {l.href ? (
              <Link href={l.href} onClick={l.onClick} className={cls}>
                {inner}
              </Link>
            ) : (
              <button type="button" onClick={l.onClick} className={cls}>
                {inner}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

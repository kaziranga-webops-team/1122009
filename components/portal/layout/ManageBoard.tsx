'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/core/utils';
import { isNavItemActive, type TileGroup } from './navConfig';

/**
 * Every screen someone runs, as tiles in groups: one tap to anything. Used
 * as the Manage page (/admin) and inside the phone's Manage sheet. A tile is
 * an icon in a soft round and the screen's name; the screen you are on is
 * ringed in the house green.
 */
export function ManageBoard({ groups, onNavigate, className }: { groups: TileGroup[]; onNavigate?: () => void; className?: string }) {
  const pathname = usePathname();
  return (
    <div className={cn('space-y-7', className)}>
      {groups.map((g) => (
        <section key={g.label} aria-labelledby={`board-${g.label}`}>
          <h2 id={`board-${g.label}`} className="px-1 pb-2.5 font-display text-[1.05rem] font-bold text-ink">
            {g.label}
          </h2>
          <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {g.items.map((item) => {
              const here = isNavItemActive(item, pathname);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={here ? 'page' : undefined}
                    className={cn(
                      'group flex h-full min-h-[6.75rem] flex-col items-center justify-center gap-2.5 rounded-[16px] border px-3 py-4 text-center transition-colors',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                      here
                        ? 'border-brand/60 bg-brand/10'
                        : 'border-hairline bg-surface-raised hover:border-brand/40 hover:bg-brand/5'
                    )}
                  >
                    <span className="grid h-11 w-11 place-items-center rounded-full bg-brand/10 text-brand transition-transform duration-200 group-hover:scale-105">
                      <item.icon className="h-[21px] w-[21px]" aria-hidden />
                    </span>
                    <span className="text-[0.875rem] font-semibold leading-snug text-ink">{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

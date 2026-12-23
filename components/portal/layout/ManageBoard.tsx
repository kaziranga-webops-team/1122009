'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { KZ } from '@/components/portal/patterns/palette';
import { cn } from '@/lib/core/utils';
import { isNavItemActive, type TileGroup } from './navConfig';

/** One colour a group, the same wherever the board is shown, so a group is found by colour before it is read. */
const COLORS: Record<string, string> = { Events: KZ.red, Announcements: KZ.brass, People: KZ.cobalt, Website: KZ.forest, 'Study zone': KZ.terracotta, You: '#7a2f6b' };

/**
 * Every screen someone runs, in short groups: one tap to anything. Used as the
 * Manage page (/admin) and inside the phone's Manage sheet. Each screen is a
 * small line, its name right beside a squared icon in its group's colour; the
 * one you are on is filled. Two across on a phone, so it all fits one screen.
 *
 * Radii: group 14px, 6px padding, so lines 8px; line 6px in, so its icon 7px.
 */
export function ManageBoard({ groups, onNavigate, className }: { groups: TileGroup[]; onNavigate?: () => void; className?: string }) {
  const pathname = usePathname();
  return (
    <div className={cn('space-y-4', className)}>
      {groups.map((g) => (
        <section key={g.label} aria-labelledby={`board-${g.label}`}>
          <h2 id={`board-${g.label}`} className="px-1 pb-1.5 text-[0.875rem] font-bold text-ink">
            {g.label}
          </h2>
          <ul className="grid grid-cols-2 gap-0.5 rounded-[14px] border border-hairline bg-surface p-1.5 sm:grid-cols-3 lg:grid-cols-4">
            {g.items.map((item) => {
              const here = isNavItemActive(item, pathname);
              return (
                <li key={item.href} className="min-w-0">
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={here ? 'page' : undefined}
                    className={cn(
                      'flex h-full min-h-11 items-center gap-2.5 rounded-[8px] px-1.5 py-1.5 transition-colors',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                      here ? 'bg-ink text-surface' : 'text-ink hover:bg-surface-sunken active:bg-surface-sunken'
                    )}
                  >
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[7px] text-[#fffaf0]" style={{ background: COLORS[g.label] ?? KZ.forest }}>
                      <item.icon className="h-4 w-4" aria-hidden />
                    </span>
                    <span className="min-w-0 text-[0.8125rem] font-semibold leading-tight">{item.label}</span>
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

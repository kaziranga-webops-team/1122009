'use client';

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/core/utils';
import { TAB_BAR, tabClass, tabIconClass } from '@/components/portal/ui/tabBar';

export interface NavTab {
  label: string;
  href: string;
  icon?: LucideIcon;
  /** Optional count after the name. */
  count?: number;
}

interface NavTabsProps {
  tabs: NavTab[];
  /** Distinguishes the shared `layoutId` when two tab bars coexist. */
  id?: string;
}

/**
 * The tab row at the top of a management page: the screens of this place, the
 * current one as a solid block (the shared look in ui/tabBar.ts). It scrolls
 * with the page, so it never sits over menus and filters.
 */
export const NavTabs: React.FC<NavTabsProps> = ({ tabs }) => {
  const pathname = usePathname();
  const listRef = useRef<HTMLDivElement>(null);

  // Keep the active tab in view when the row overflows on narrow screens.
  useEffect(() => {
    const active = listRef.current?.querySelector('[aria-current="page"]');
    active?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }, [pathname]);

  // The tab this page is under: the most specific one, so "Announcements"
  // does not light on its own "Website bar" page.
  const under = (href: string) => pathname === href || pathname.startsWith(href + '/');
  const current = tabs.filter((t) => under(t.href)).sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <nav aria-label="Section" className="mb-6">
      <div ref={listRef} className={cn(TAB_BAR, 'md:w-fit md:max-w-full')}>
        {tabs.map((tab) => {
          const on = tab.href === current;
          const Icon = tab.icon;
          return (
            <Link key={tab.href} href={tab.href} aria-current={on ? 'page' : undefined} className={cn(tabClass(on), 'grow md:grow-0')}>
              {Icon && <Icon className={tabIconClass(on)} aria-hidden />}
              {tab.label}
              {typeof tab.count === 'number' && <span className="font-normal opacity-75 nums">{tab.count}</span>}
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

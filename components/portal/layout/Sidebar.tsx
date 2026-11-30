'use client';

import React, { useEffect, useState } from 'react';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { getNavSections } from './navConfig';
import { NavSectionBlock } from './NavList';
import { SidebarAccount } from './AccountMenu';

/** The house seal in a ringed disc, with "K" standing in if the file fails. */
export const BrandSeal: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) => {
  const [failed, setFailed] = useState(false);
  return (
    <span
      aria-hidden
      className={`shrink-0 grid place-items-center rounded-full overflow-hidden bg-surface-sunken text-ink
        font-display text-[1.1rem] ring-1 ring-hairline-strong ${className}`}
    >
      {failed ? (
        'K'
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src="/kaziranga-logo.svg" alt="" className="w-full h-full object-cover" onError={() => setFailed(true)} />
      )}
    </span>
  );
};

const COLLAPSE_KEY = 'kz-sidebar-collapsed';

/** Wordmark + strapline. */
export const BrandLockup: React.FC = () => (
  <span className="flex items-center gap-2.5 min-w-0">
    <BrandSeal />
    <span className="min-w-0 leading-none">
      <span className="block truncate font-display text-[1.05rem] text-ink">Kaziranga House</span>
    </span>
  </span>
);

/**
 * The sidebar: a plain panel the full height of the window, flush to the
 * left edge. The brand row lines up with the top bar; the places scroll in the middle; you are at the foot. Tablets
 * get the icon rail; laptops choose.
 */
export const Sidebar: React.FC = () => {
  const pathname = usePathname();
  const { user } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [narrow, setNarrow] = useState(false);

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(COLLAPSE_KEY) === '1');
    } catch {}
    const m = window.matchMedia('(max-width: 1023px)');
    const update = () => setNarrow(m.matches);
    update();
    m.addEventListener('change', update);
    return () => m.removeEventListener('change', update);
  }, []);

  const toggle = () => {
    setCollapsed((was) => {
      try {
        localStorage.setItem(COLLAPSE_KEY, was ? '0' : '1');
      } catch {}
      return !was;
    });
  };

  if (!user) return null;

  const sections = getNavSections(user.role);
  const rail = collapsed || narrow;

  return (
    <aside
      className={`hidden md:flex sticky top-0 z-30 h-dvh shrink-0 flex-col border-r border-hairline bg-surface-raised
        transition-[width] duration-200 ease-out ${rail ? 'w-[72px]' : 'w-[240px]'}`}
    >
      <div className={`flex h-14 shrink-0 items-center ${rail ? 'justify-center px-2' : 'justify-between pl-4 pr-2'}`}>
        <Link href="/dashboard" aria-label="Kaziranga House: home" className="min-w-0 rounded-lg">
          {rail ? <BrandSeal /> : <BrandLockup />}
        </Link>
        {!narrow && !rail && (
          <button
            type="button"
            onClick={toggle}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-ink-faint hover:bg-surface-sunken hover:text-ink"
          >
            <PanelLeftClose className="h-4 w-4" aria-hidden />
          </button>
        )}
      </div>

      <nav aria-label="Main navigation" className={`min-h-0 flex-1 overflow-y-auto no-scrollbar py-3 ${rail ? 'px-2' : 'px-3'}`}>
        {sections.map((section, i) => (
          <NavSectionBlock key={section.id} section={section} pathname={pathname} isFirst={i === 0} collapsed={rail} />
        ))}
      </nav>

      <div className={`shrink-0 space-y-1 border-t border-hairline ${rail ? 'p-2' : 'p-3'}`}>
        {!narrow && collapsed && (
          <button
            type="button"
            onClick={toggle}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="mx-auto grid h-8 w-8 place-items-center rounded-md text-ink-faint hover:bg-surface-sunken hover:text-ink"
          >
            <PanelLeftOpen className="h-4 w-4" aria-hidden />
          </button>
        )}
        <SidebarAccount collapsed={rail} />
      </div>
    </aside>
  );
};

'use client';

import React, { useEffect, useState } from 'react';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { getNavSections } from './navConfig';
import { NavSectionBlock } from './NavList';
import { SidebarCreate } from './SidebarCreate';
import { createActions } from './organiserShortcuts';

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
        <img src="/kaziranga-logo.webp" alt="" className="w-full h-full object-cover" onError={() => setFailed(true)} />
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
 * left edge. The brand row lines up with the top bar; the places scroll in the middle. Your account is at the top right of the bar. Tablets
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
      data-portal-sidebar
      className={`hidden md:flex sticky top-0 z-30 h-dvh shrink-0 flex-col border-r border-hairline bg-surface-raised
        transition-[width] duration-200 ease-out ${rail ? 'w-[72px]' : 'w-[240px]'}`}
    >
      <div className={`flex h-14 shrink-0 items-center ${rail ? 'justify-center px-2' : 'justify-between pl-4 pr-2'}`}>
        {collapsed && !narrow ? (
          // Collapsed by choice: the seal is the way back out, like ChatGPT's
          // and Gemini's sidebars. Hovering or focusing it swaps the seal for
          // the expand icon, so the click is never a surprise. (Home is in
          // the list just below.)
          <button
            type="button"
            onClick={toggle}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="group relative grid h-10 w-10 place-items-center rounded-[8px] hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <span className="transition-opacity duration-150 group-hover:opacity-0 group-focus-visible:opacity-0">
              <BrandSeal />
            </span>
            <PanelLeftOpen
              className="absolute h-[18px] w-[18px] text-ink opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
              aria-hidden
            />
          </button>
        ) : (
          <Link href="/dashboard" aria-label="Kaziranga House: home" className="min-w-0 rounded-lg">
            {rail ? <BrandSeal /> : <BrandLockup />}
          </Link>
        )}
        {!narrow && !rail && (
          <button
            type="button"
            onClick={toggle}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-[8px] text-ink-faint hover:bg-surface-sunken hover:text-ink"
          >
            <PanelLeftClose className="h-4 w-4" aria-hidden />
          </button>
        )}
      </div>

      <SidebarCreate actions={createActions(user)} rail={rail} />

      <nav aria-label="Main navigation" className={`min-h-0 flex-1 overflow-y-auto no-scrollbar py-3 ${rail ? 'px-2' : 'px-3'}`}>
        {sections.map((section, i) => (
          <NavSectionBlock key={section.id} section={section} pathname={pathname} isFirst={i === 0} collapsed={rail} />
        ))}
      </nav>

    </aside>
  );
};

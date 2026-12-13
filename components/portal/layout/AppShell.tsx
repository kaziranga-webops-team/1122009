'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { Navbar } from './Navbar';
import { Sidebar } from './Sidebar';
import { BottomNav } from './BottomNav';
import { DemoRoleSwitcher } from './DemoRoleSwitcher';
import { ViewAsBanner } from './ViewAsSwitcher';
import { PageTransition } from '@/components/portal/ui/Motion';
import { WelcomeDetails } from './WelcomeDetails';
import { createActions } from './organiserShortcuts';
import { cn } from '@/lib/core/utils';
import AnnouncementBar from '@/components/kz/announcement/AnnouncementBar';

const AUTH_PAGES = ['/login'];

/**
 * Two floating panels on the page ground: the sidebar runs the full height on
 * the left, and the top bar sits beside it over the content — it does not
 * span the window, so the sidebar's brand block is never cut by it.
 */
export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const pathname = usePathname();
  const { user } = useAuth();

  if (AUTH_PAGES.includes(pathname) || !user) {
    return <div className="ed-app relative z-[1] min-h-screen flex flex-col bg-surface">{children}</div>;
  }

  return (
    <div className="ed-app relative z-[1] min-h-screen flex flex-col bg-surface">
      <AnnouncementBar place="portal" />
      <DemoRoleSwitcher />
      <ViewAsBanner />
      <WelcomeDetails />

      <div data-portal-row className="flex-1 w-full flex items-start">
        <Sidebar />

        <div className="flex-1 min-w-0 flex flex-col px-4 sm:px-6 lg:px-8">
          <Navbar />

          {/* `--gutter` is 0: the panels already carry the page margin, so
              nothing inside main bleeds past the top bar's edges. */}
          {/* Phones: room for the floating tab bar, and for the + above it when
              this person can add things, so neither covers a page's end. */}
          <main
            id="main"
            className={cn(
              'flex-1 min-w-0 w-full max-w-[1320px] mx-auto [--gutter:0px] pt-6 md:pb-12',
              createActions(user).length ? 'pb-[calc(env(safe-area-inset-bottom)+11rem)]' : 'pb-[calc(env(safe-area-inset-bottom)+7.5rem)]'
            )}
          >
            {/* Keyed on pathname so each route entrance replays. */}
            <PageTransition key={pathname} className="w-full">
              {children}
            </PageTransition>
          </main>
        </div>
      </div>

      <BottomNav />
    </div>
  );
};

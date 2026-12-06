'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Crown, Shield, Search } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { ROLE_LABELS } from '@/lib/portal/permissions';
import { BrandSeal } from './Sidebar';
import { NotificationBell } from '@/components/portal/notifications/NotificationBell';
import { MobileAccountButton, TopAccountMenu } from './AccountMenu';
import { Badge } from '@/components/portal/ui/Badge';
import { cn } from '@/lib/utils';
import { ViewAsSwitcher } from './ViewAsSwitcher';

export const roleBadge = (role?: string) => {
  switch (role) {
    case 'SUPER_ADMIN':
      return (
        <Badge tone="accent" size="sm">
          <Crown className="w-3 h-3" aria-hidden />
          Super Admin
        </Badge>
      );
    case 'ADMIN':
      return (
        <Badge tone="info" size="sm">
          <Shield className="w-3 h-3" aria-hidden />
          Admin
        </Badge>
      );
    case 'RC':
    case 'COMMUNITY_HEAD':
      return (
        <Badge tone="brand" size="sm">
          {ROLE_LABELS[role]}
        </Badge>
      );
    default:
      return (
        <Badge tone="neutral" size="sm" className="dark:bg-white/10 dark:text-white/70 dark:border-white/15">
          Member
        </Badge>
      );
  }
};

export const Avatar: React.FC<{ src?: string; name: string; className?: string }> = ({
  src,
  name,
  className,
}) =>
  src ? (
    <img
      src={src}
      alt=""
      // Google profile photos can refuse requests that carry the page address.
      referrerPolicy="no-referrer"
      className={cn(
        'rounded-full object-cover ring-1 ring-hairline-strong',
        className
      )}
    />
  ) : (
    <span
      className={cn(
        'grid place-items-center rounded-full bg-surface-sunken text-ink border border-hairline-strong font-extrabold',
        className
      )}
      aria-hidden
    >
      {name.charAt(0).toUpperCase()}
    </span>
  );

export const Navbar: React.FC = () => {
  const pathname = usePathname();
  const { user } = useAuth();

  const openSearch = () => window.dispatchEvent(new CustomEvent('open-command-palette'));

  if (pathname === '/login' || pathname === '/access-denied' || !user) return null;

  return (
    <header className="sticky top-0 z-30 -mx-4 flex h-14 items-center gap-2 border-b border-hairline bg-surface px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">

      {/* Phones: the house seal, home. From tablets up the sidebar carries it. */}
      <Link href="/dashboard" aria-label="Home" className="md:hidden shrink-0 rounded-full">
        <BrandSeal className="w-8 h-8" />
      </Link>

      {/* The brand lives in the sidebar, so the bar opens on the one thing
          people reach for most. */}
      <button
        type="button"
        onClick={openSearch}
        title="Search"
        aria-label="Search"
        className="sm:hidden grid place-items-center w-10 h-10 rounded-lg text-ink-muted hover:text-ink hover:bg-surface-sunken transition-colors"
      >
        <Search className="w-5 h-5" aria-hidden />
      </button>
      <button
        type="button"
        onClick={openSearch}
        title="Search or jump to (⌘K)"
        aria-label="Search or jump to"
        className="hidden sm:flex flex-1 min-w-0 max-w-[340px] items-center gap-2 h-9 pl-3 pr-1.5
          rounded-lg bg-surface-raised border border-hairline text-ink-muted
          hover:border-hairline-strong transition-colors text-left"
      >
        <Search className="w-4 h-4 shrink-0" aria-hidden />
        <span className="flex-1 truncate text-[0.85rem]">Search events, people, pages…</span>
        <kbd className="hidden sm:inline-flex items-center px-[7px] py-[3px] rounded-[7px] text-[0.75rem] font-bold
          font-[inherit] bg-surface-raised border border-hairline">
          ⌘K
        </kbd>
      </button>

      <div className="flex items-center gap-1 ml-auto">
        <ViewAsSwitcher />
        <NotificationBell />
        {/* You, at the top right: a sheet on phones, a menu from tablets up. */}
        <span aria-hidden className="mx-1 hidden h-6 w-px bg-hairline md:block" />
        <span className="md:hidden">
          <MobileAccountButton />
        </span>
        <span className="hidden md:block">
          <TopAccountMenu />
        </span>
      </div>
    </header>
  );
};

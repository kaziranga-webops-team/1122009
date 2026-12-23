'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Globe } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { BrandSeal } from './Sidebar';
import { NotificationBell } from '@/components/portal/notifications/NotificationBell';
import { ThemeToggle } from './ThemeToggle';
import { MobileAccountButton, TopAccountMenu } from './AccountMenu';
import { cn } from '@/lib/core/utils';
import { InlineSearch } from './command-palette/InlineSearch';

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
        'rounded-[28%] object-cover ring-1 ring-hairline-strong',
        className
      )}
    />
  ) : (
    <span
      className={cn(
        'grid place-items-center rounded-[28%] bg-surface-sunken text-ink border border-hairline-strong font-extrabold',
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

  if (pathname === '/login' || !user) return null;

  return (
    <header className="sticky top-0 z-30 -mx-4 flex h-14 items-center gap-2 border-b border-hairline bg-surface px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">

      {/* Phones: the house seal, home. From tablets up the sidebar carries it. */}
      <Link href="/dashboard" aria-label="Home" className="md:hidden shrink-0 rounded-full">
        <BrandSeal className="w-8 h-8" />
      </Link>

      {/* The brand lives in the sidebar, so the bar opens on the one thing
          people reach for most: search, typed right here, with the results
          dropping down under it (no pop-up over the page). */}
      <InlineSearch />

      <div className="flex shrink-0 items-center gap-1 ml-auto">
        {/* Tablets and laptops have room for these two in the bar; phones find
            them in the top corner of the account page. */}
        <Link
          href="/"
          title="Go to the website"
          aria-label="Go to the website"
          className="hidden h-11 w-11 place-items-center rounded-[10px] text-ink transition-colors hover:bg-surface-sunken md:grid"
        >
          <Globe className="h-5 w-5" aria-hidden />
        </Link>
        <span className="hidden md:block">
          <ThemeToggle />
        </span>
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

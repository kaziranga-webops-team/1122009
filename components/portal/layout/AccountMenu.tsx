'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, ChevronDown, Globe, LogOut, User as UserIcon, Users } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useNotifications } from '@/context/NotificationContext';
import { ROLE_LABELS } from '@/lib/portal/permissions';
import { toRegion } from '@/lib/portal/regions';
import { cn } from '@/lib/core/utils';
import { Avatar } from './Navbar';
import { ThemeToggle } from './ThemeToggle';
import { Sheet, SheetLink } from './Sheet';
import { ViewAsSection } from './ViewAs';

/** Who you are, and everything about your account, in one list. */
function AccountContent({ onNavigate }: { onNavigate?: () => void }) {
  const { user, logout } = useAuth();
  const { unreadCount } = useNotifications();
  const pathname = usePathname();
  if (!user) return null;
  const region = toRegion(user.region);
  const under = (p: string) => pathname === p || pathname.startsWith(p + '/');

  return (
    <div className="space-y-1">
      <div className="mb-2 flex items-center gap-3 rounded-xl bg-surface-sunken p-3">
        <Avatar src={user.avatarUrl} name={user.name} className="h-12 w-12 shrink-0 text-[1.05rem] ring-2 ring-brand/25 ring-offset-2 ring-offset-[rgb(var(--surface-sunken))]" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-ink">{user.name}</p>
          <p className="truncate text-caption text-ink-muted">
            {ROLE_LABELS[user.role] ?? 'Member'}
            {region ? ` · ${region}` : ''}
          </p>
        </div>
      </div>
      {/* Admins only: preview the portal as a lower role. */}
      <div className="pb-1">
        <ViewAsSection onDone={onNavigate} />
      </div>
      <SheetLink href="/dashboard/profile" icon={UserIcon} label="Profile & member pass" active={under('/dashboard/profile')} onClick={onNavigate} />
      <SheetLink href="/dashboard/communities" icon={Users} label="My communities" active={under('/dashboard/communities')} onClick={onNavigate} />
      <SheetLink href="/dashboard/notifications" icon={Bell} label="All notifications" active={under('/dashboard/notifications')} badge={unreadCount} onClick={onNavigate} />
      <SheetLink href="/" icon={Globe} label="Go to the website" onClick={onNavigate} />
      <div className="flex min-h-12 items-center justify-between gap-3 px-3">
        <span className="text-[0.9375rem] font-semibold text-ink">Theme</span>
        <ThemeToggle />
      </div>
      <button
        type="button"
        onClick={logout}
        className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-[0.9375rem] font-semibold text-signal-danger hover:bg-signal-danger/10"
      >
        <span className="grid h-9 w-9 place-items-center rounded-lg bg-signal-danger/10">
          <LogOut className="h-[18px] w-[18px]" aria-hidden />
        </span>
        Sign out
      </button>
    </div>
  );
}

/**
 * Laptops and tablets: you, at the top right of the bar. Your photo in your
 * region's ring, your first name and role; it opens the account menu below.
 */
export function TopAccountMenu() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!user) return null;
  const firstName = user.name?.trim().split(/\s+/)[0] || 'You';

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Your account: ${user.name}`}
        className={cn(
          'flex h-11 items-center gap-2.5 rounded-full border border-transparent py-1 pl-1 pr-3 text-left transition-colors hover:border-hairline hover:bg-surface-raised',
          open && 'border-hairline bg-surface-raised'
        )}
      >
        <span className="relative shrink-0">
          <Avatar src={user.avatarUrl} name={user.name} className="h-9 w-9 text-[0.85rem] ring-2 ring-brand/25 ring-offset-2 ring-offset-[rgb(var(--surface))]" />
          <span aria-hidden className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[rgb(var(--surface))] bg-signal-live" />
        </span>
        <span className="hidden min-w-0 leading-tight lg:block">
          <span className="block max-w-[9rem] truncate text-[0.875rem] font-semibold text-ink">{firstName}</span>
          <span className="block max-w-[9rem] truncate text-[0.75rem] text-ink-muted">{ROLE_LABELS[user.role] ?? 'Member'}</span>
        </span>
        <ChevronDown className={cn('hidden h-4 w-4 shrink-0 text-ink-faint transition-transform duration-200 lg:block', open && 'rotate-180')} aria-hidden />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="absolute right-0 top-full z-50 mt-2 max-h-[calc(100vh-6rem)] w-80 origin-top-right overflow-y-auto rounded-2xl border border-hairline bg-surface-overlay p-2 shadow-e-3"
          >
            <AccountContent onNavigate={() => setOpen(false)} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Phones: the avatar at the top right opens the same list as a sheet. */
export function MobileAccountButton() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  useEffect(() => setOpen(false), [pathname]);
  if (!user) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label="Your account"
        className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full"
      >
        <Avatar src={user.avatarUrl} name={user.name} className="h-8 w-8 text-[0.8rem] ring-2 ring-brand/25 ring-offset-2 ring-offset-[rgb(var(--surface))]" />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="You">
        <AccountContent onNavigate={() => setOpen(false)} />
      </Sheet>
    </>
  );
}

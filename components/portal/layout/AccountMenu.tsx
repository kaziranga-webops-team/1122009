'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, ChevronsUpDown, Globe, LogOut, User as UserIcon } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useNotifications } from '@/context/NotificationContext';
import { ROLE_LABELS } from '@/lib/portal/permissions';
import { toRegion } from '@/lib/portal/regions';
import { getRegionArt } from '@/components/portal/patterns';
import { cn } from '@/lib/utils';
import { Avatar } from './Navbar';
import { ThemeToggle } from './ThemeToggle';
import { Sheet, SheetLink } from './Sheet';

/** Who you are, and everything about your account, in one list. */
function AccountContent({ onNavigate }: { onNavigate?: () => void }) {
  const { user, logout } = useAuth();
  const { unreadCount } = useNotifications();
  const pathname = usePathname();
  if (!user) return null;
  const region = toRegion(user.region);
  const art = getRegionArt(user.region);
  const under = (p: string) => pathname === p || pathname.startsWith(p + '/');

  return (
    <div className="space-y-1">
      <div className="mb-2 flex items-center gap-3 rounded-xl bg-surface-sunken p-3">
        <span className="relative grid h-12 w-12 shrink-0 place-items-center">
          <art.Medallion size={48} className="absolute inset-0" />
          <Avatar src={user.avatarUrl} name={user.name} className="relative h-9 w-9 text-[0.95rem] ring-2 ring-[rgb(var(--surface-raised))]" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-ink">{user.name}</p>
          <p className="truncate text-caption text-ink-muted">
            {ROLE_LABELS[user.role] ?? 'Member'}
            {region ? ` · ${region}` : ''}
          </p>
        </div>
      </div>
      <SheetLink href="/dashboard/profile" icon={UserIcon} label="Profile & member pass" active={under('/dashboard/profile')} onClick={onNavigate} />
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
 * The foot of the sidebar: your photo in your region's ring, your name and
 * where you're from. It opens the account menu upwards. In the icon rail it
 * is just the photo.
 */
export function SidebarAccount({ collapsed }: { collapsed: boolean }) {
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
  const art = getRegionArt(user.region);
  const firstName = user.name?.trim().split(/\s+/)[0] || 'You';
  const region = toRegion(user.region);

  return (
    <div ref={box} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Your account: ${user.name}`}
        className={cn(
          'flex w-full items-center gap-3 rounded-xl p-1.5 text-left transition-colors hover:bg-surface-sunken',
          open && 'bg-surface-sunken',
          collapsed && 'justify-center'
        )}
      >
        <span className="relative grid h-10 w-10 shrink-0 place-items-center">
          <art.Medallion size={40} className="absolute inset-0" />
          <Avatar src={user.avatarUrl} name={user.name} className="relative h-8 w-8 text-[0.85rem] ring-2 ring-[rgb(var(--surface-raised))]" />
        </span>
        {!collapsed && (
          <>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-[0.9rem] font-bold text-ink">{firstName}</span>
              <span className="block truncate text-[0.75rem] text-ink-muted">{region || ROLE_LABELS[user.role] || 'Member'}</span>
            </span>
            <ChevronsUpDown className="h-4 w-4 shrink-0 text-ink-faint" aria-hidden />
          </>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className={cn(
              'absolute bottom-full z-50 mb-2 w-72 origin-bottom-left rounded-xl border border-hairline bg-surface-overlay p-2 shadow-e-3',
              collapsed ? 'left-0' : 'left-0 right-0 w-auto min-w-72'
            )}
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
  const art = getRegionArt(user.region);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label="Your account"
        className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full"
      >
        <art.Medallion size={40} className="absolute inset-0.5" />
        <Avatar src={user.avatarUrl} name={user.name} className="relative h-7 w-7 text-[0.75rem] ring-2 ring-[rgb(var(--surface-raised))]" />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="You">
        <AccountContent onNavigate={() => setOpen(false)} />
      </Sheet>
    </>
  );
}

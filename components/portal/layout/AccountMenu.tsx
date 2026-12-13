'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { createPortal } from 'react-dom';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, Bell, ChevronDown, ChevronRight, Globe, IdCard, LogOut, Moon, User as UserIcon, Users, type LucideIcon } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useNotifications } from '@/context/NotificationContext';
import { ROLE_LABELS } from '@/lib/portal/permissions';
import { toRegion } from '@/lib/portal/regions';
import { cn } from '@/lib/core/utils';
import { JaaliLattice } from '@/components/portal/patterns';
import { Avatar } from './Navbar';
import { ThemeToggle } from './ThemeToggle';
import { ViewAsSection } from './ViewAs';

/** One row of a settings group: icon, name, an optional count, and the way in. */
function Row({ href, icon: Icon, label, badge, onClick }: { href: string; icon: LucideIcon; label: string; badge?: number; onClick?: () => void }) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="flex min-h-14 items-center gap-4 px-4 transition-colors hover:bg-surface-sunken focus-visible:bg-surface-sunken focus-visible:outline-none"
    >
      <Icon className="h-5 w-5 shrink-0 text-ink-muted" aria-hidden />
      <span className="min-w-0 flex-1 truncate text-[0.95rem] font-semibold text-ink">{label}</span>
      {!!badge && (
        <span className="grid h-6 min-w-6 place-items-center rounded-full bg-signal-danger px-1.5 text-[0.75rem] font-bold text-white">{badge > 99 ? '99+' : badge}</span>
      )}
      <ChevronRight className="h-4 w-4 shrink-0 text-ink-faint" aria-hidden />
    </Link>
  );
}

/** A group of rows on one card, hairlines between them. */
function Group({ children }: { children: React.ReactNode }) {
  return <div className="divide-y divide-hairline overflow-hidden rounded-[18px] border border-hairline bg-surface-raised">{children}</div>;
}

/**
 * Your account as a page of its own, the way a payments app shows it: your
 * photo large at the top on the house's jaali, your name, email and role,
 * the way to your member pass, then your settings in groups, and signing
 * out on its own at the end. Phones: the whole screen. Laptops: a tall
 * panel from the right.
 */
function AccountPage({ onClose }: { onClose: () => void }) {
  const { user, logout } = useAuth();
  const { unreadCount } = useNotifications();
  const reduce = useReducedMotion();
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  // The page behind stays put, and Escape closes.
  useEffect(() => {
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closeRef.current();
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  if (!user) return null;
  const region = toRegion(user.region);
  const close = () => closeRef.current();

  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label="Your account">
      {/* Laptops: the portal stays in view beside the panel, a little dimmed. */}
      <motion.div
        aria-hidden
        className="absolute inset-0 hidden bg-[rgb(28_19_12/0.35)] md:block"
        initial={reduce ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={close}
      />
      <motion.div
        initial={reduce ? false : { x: '100%' }}
        animate={{ x: 0 }}
        exit={reduce ? { opacity: 0 } : { x: '100%' }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="absolute inset-y-0 right-0 flex w-full flex-col bg-surface md:w-[440px] md:border-l md:border-hairline md:shadow-e-4"
      >
        <div className="flex h-14 shrink-0 items-center gap-2 px-2 pt-[env(safe-area-inset-top)]">
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="grid h-11 w-11 place-items-center rounded-full text-ink hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden />
          </button>
          <h2 className="font-display text-[1.1rem] font-bold text-ink">Your account</h2>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-[calc(env(safe-area-inset-bottom)+1.5rem)]">
          {/* who you are */}
          <section className="relative isolate overflow-hidden rounded-[22px] px-5 pb-6 pt-7 text-center">
            <JaaliLattice fade="radial" className="-z-10" />
            <Avatar
              src={user.avatarUrl}
              name={user.name}
              className="mx-auto h-24 w-24 text-[2rem] ring-4 ring-brand/25 ring-offset-4 ring-offset-[rgb(var(--surface))]"
            />
            <p className="mt-4 font-display text-[1.5rem] font-bold leading-tight text-ink">{user.name}</p>
            {user.email && <p className="mt-1 truncate text-[0.9rem] text-ink-muted">{user.email}</p>}
            <p className="mt-3 flex flex-wrap items-center justify-center gap-2">
              <span className="rounded-full bg-brand/10 px-3 py-1 text-[0.8rem] font-semibold text-brand">{ROLE_LABELS[user.role] ?? 'Member'}</span>
              {region && <span className="rounded-full bg-surface-sunken px-3 py-1 text-[0.8rem] font-semibold text-ink-muted">{region}</span>}
            </p>
            <Link
              href="/dashboard/profile"
              onClick={close}
              className="mt-5 inline-flex h-11 items-center gap-2 rounded-full border border-hairline-strong bg-surface-raised px-5 text-[0.9rem] font-semibold text-ink hover:border-brand/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <IdCard className="h-4 w-4 text-brand" aria-hidden />
              Your member pass
            </Link>
          </section>

          <div className="mt-2 space-y-3">
            {/* Admins only: preview the portal as a lower role. */}
            <ViewAsSection onDone={close} />

            <Group>
              <Row href="/dashboard/profile" icon={UserIcon} label="Profile and details" onClick={close} />
              <Row href="/dashboard/communities" icon={Users} label="My communities" onClick={close} />
              <Row href="/dashboard/notifications" icon={Bell} label="Notifications" badge={unreadCount} onClick={close} />
            </Group>

            <Group>
              <div className="flex min-h-14 items-center gap-4 px-4">
                <Moon className="h-5 w-5 shrink-0 text-ink-muted" aria-hidden />
                <span className="flex-1 text-[0.95rem] font-semibold text-ink">Theme</span>
                <ThemeToggle />
              </div>
              <Row href="/" icon={Globe} label="Go to the website" onClick={close} />
            </Group>

            <Group>
              <button
                type="button"
                onClick={logout}
                className="flex min-h-14 w-full items-center gap-4 px-4 text-left text-[0.95rem] font-semibold text-signal-danger hover:bg-signal-danger/10 focus-visible:bg-signal-danger/10 focus-visible:outline-none"
              >
                <LogOut className="h-5 w-5 shrink-0" aria-hidden />
                Sign out
              </button>
            </Group>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

/** Opens the account page; closes it when you move to another page. */
function useAccountPage() {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const pathname = usePathname();
  useEffect(() => setMounted(true), []);
  useEffect(() => setOpen(false), [pathname]);
  const page = mounted
    ? createPortal(<AnimatePresence>{open && <AccountPage onClose={() => setOpen(false)} />}</AnimatePresence>, document.body)
    : null;
  return { open, setOpen, page };
}

/**
 * Laptops and tablets: you, at the top right of the bar. Your photo, your
 * first name and role; it opens your account page.
 */
export function TopAccountMenu() {
  const { user } = useAuth();
  const { open, setOpen, page } = useAccountPage();
  if (!user) return null;
  const firstName = user.name?.trim().split(/\s+/)[0] || 'You';

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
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
        <ChevronDown className="hidden h-4 w-4 shrink-0 text-ink-faint lg:block" aria-hidden />
      </button>
      {page}
    </>
  );
}

/** Phones: the avatar at the top right opens the same account page. */
export function MobileAccountButton() {
  const { user } = useAuth();
  const { setOpen, page } = useAccountPage();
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
      {page}
    </>
  );
}

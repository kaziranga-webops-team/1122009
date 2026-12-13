'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronDown, Plus } from 'lucide-react';
import { cn } from '@/lib/core/utils';
import type { CreateAction } from './organiserShortcuts';

/**
 * "+ New" at the top of the sidebar: the laptop's version of the + above the
 * phone's tab bar, with the same list (only what this role may add). Like
 * Gmail's Compose or Notion's New: one obvious place to start anything.
 * Collapsed to the icon rail, it is a square + with the same menu.
 *
 * Radii: button 8px; menu 12px with 6px inset, so rows 6px.
 */
export const SidebarCreate: React.FC<{ actions: CreateAction[]; rail: boolean }> = ({ actions, rail }) => {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const reduce = useReducedMotion();

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!actions.length) return null;

  return (
    <div ref={wrap} className={cn('relative shrink-0', rail ? 'px-2 pb-1' : 'px-3 pb-1')}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={rail ? 'Add new' : undefined}
        title={rail ? 'Add new' : undefined}
        className={cn(
          'flex h-11 w-full items-center rounded-[8px] bg-brand text-[0.9375rem] font-semibold text-brand-contrast transition-colors hover:bg-brand/90',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface-raised',
          rail ? 'justify-center' : 'gap-2 px-3'
        )}
      >
        <Plus className="h-5 w-5 shrink-0" strokeWidth={2.4} aria-hidden />
        {!rail && (
          <>
            <span className="flex-1 text-left">New</span>
            <ChevronDown className={cn('h-4 w-4 opacity-80 transition-transform duration-150', open && 'rotate-180')} aria-hidden />
          </>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            role="menu"
            aria-label="Add new"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={{ duration: 0.14, ease: 'easeOut' }}
            className={cn(
              'kz-island absolute z-50 mt-2 w-72 rounded-[12px] p-1.5',
              rail ? 'left-full top-0 ml-2 mt-0' : 'left-3'
            )}
          >
            {actions.map((a) => (
              <li key={a.id} role="none">
                <Link
                  role="menuitem"
                  href={a.href}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 rounded-[6px] px-2 py-2 transition-colors hover:bg-surface-sunken focus-visible:bg-surface-sunken focus-visible:outline-none"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[6px] bg-brand/12 text-brand">
                    <a.icon className="h-[18px] w-[18px]" aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[0.875rem] font-semibold text-ink">{a.label}</span>
                    <span className="block truncate text-[0.75rem] text-ink-muted">{a.hint}</span>
                  </span>
                </Link>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
};

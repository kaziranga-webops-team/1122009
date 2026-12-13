'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { cn } from '@/lib/core/utils';
import type { CreateAction } from './organiserShortcuts';

/**
 * The round + above the right end of the phone's tab bar (Material 3
 * Expressive's FAB menu, which replaced the old speed dial). It opens a short
 * stack of what this person may add, nothing they may not; the + turns into
 * a close mark, and tapping outside, Escape or choosing closes it.
 */
export const CreateMenu: React.FC<{ actions: CreateAction[] }> = ({ actions }) => {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  if (!actions.length) return null;

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.button
            type="button"
            aria-label="Close"
            tabIndex={-1}
            onClick={() => setOpen(false)}
            className="pointer-events-auto fixed inset-0 z-0 bg-[rgb(28_19_12/0.28)]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.15 }}
          />
        )}
      </AnimatePresence>

      <div className="pointer-events-none absolute bottom-full right-0 z-10 mb-3 flex flex-col items-end gap-2">
        <AnimatePresence>
          {open && (
            <motion.ul
              id="create-menu"
              aria-label="Add new"
              className="pointer-events-auto flex flex-col items-end gap-2"
              initial="closed"
              animate="open"
              exit="closed"
              variants={{ open: { transition: { staggerChildren: reduce ? 0 : 0.03, staggerDirection: -1 } }, closed: {} }}
            >
              {actions.map((a) => (
                <motion.li
                  key={a.id}
                  variants={
                    reduce
                      ? { open: { opacity: 1 }, closed: { opacity: 0 } }
                      : { open: { opacity: 1, y: 0, scale: 1 }, closed: { opacity: 0, y: 8, scale: 0.96 } }
                  }
                  transition={{ duration: 0.16, ease: 'easeOut' }}
                  style={{ transformOrigin: 'right center' }}
                >
                  <Link
                    href={a.href}
                    onClick={() => setOpen(false)}
                    className="kz-island flex min-h-12 items-center gap-3 rounded-[12px] py-1.5 pl-4 pr-1.5 text-left"
                  >
                    <span className="flex min-w-0 flex-col">
                      <span className="text-[0.9375rem] font-semibold leading-tight text-ink">{a.label}</span>
                      <span className="text-[0.75rem] leading-tight text-ink-muted">{a.hint}</span>
                    </span>
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[6px] bg-brand/12 text-brand">
                      <a.icon className="h-5 w-5" aria-hidden />
                    </span>
                  </Link>
                </motion.li>
              ))}
            </motion.ul>
          )}
        </AnimatePresence>

        <button
          ref={buttonRef}
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="create-menu"
          aria-label={open ? 'Close add menu' : 'Add new'}
          className={cn(
            'kz-island-action pointer-events-auto grid h-14 w-14 place-items-center rounded-[16px]',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface',
            open ? 'bg-ink text-surface' : 'bg-brand text-brand-contrast'
          )}
        >
          <Plus className={cn('h-7 w-7 stroke-[2.4] transition-transform duration-200 motion-reduce:transition-none', open && 'rotate-45')} aria-hidden />
        </button>
      </div>
    </>
  );
};

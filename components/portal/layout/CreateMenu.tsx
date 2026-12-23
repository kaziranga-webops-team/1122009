'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { cn } from '@/lib/core/utils';
import type { CreateAction } from './createActions';

/**
 * The + above the right end of the phone's tab bar. It opens a short
 * column of small lines, one for each thing this person may add and nothing
 * they may not: the name right beside its own coloured icon, the icons in one
 * line above the +. The + turns into a close mark; tapping outside, Escape or
 * choosing closes it.
 *
 * Radii: line 12px, icon 5px in, so 7px; the + 12px like the bar it sits on.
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

      <div className="pointer-events-none absolute bottom-full right-0 z-10 mb-2.5 flex flex-col items-end gap-2.5">
        <AnimatePresence>
          {open && (
            <motion.ul
              id="create-menu"
              aria-label="Add new"
              className="flex flex-col items-end gap-1.5"
              initial="closed"
              animate="open"
              exit="closed"
              variants={{ open: { transition: { staggerChildren: reduce ? 0 : 0.03, staggerDirection: -1 } }, closed: {} }}
            >
              {actions.map((a) => (
                <motion.li
                  key={a.id}
                  className="pointer-events-auto"
                  variants={reduce ? { open: { opacity: 1 }, closed: { opacity: 0 } } : { open: { opacity: 1, y: 0, scale: 1 }, closed: { opacity: 0, y: 8, scale: 0.96 } }}
                  transition={{ duration: 0.16, ease: 'easeOut' }}
                  style={{ transformOrigin: 'right center' }}
                >
                  <Link
                    href={a.href}
                    onClick={() => setOpen(false)}
                    className="kz-island flex h-11 items-center gap-2.5 rounded-[12px] pl-3.5 pr-[5px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  >
                    <span className="whitespace-nowrap text-[0.875rem] font-semibold text-ink">{a.label}</span>
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[7px] text-[#fffaf0]" style={{ background: a.color }}>
                      <a.icon className="h-4 w-4" aria-hidden />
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
            'kz-island-action pointer-events-auto grid h-11 w-11 place-items-center rounded-[12px]',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface',
            open ? 'bg-ink text-surface' : 'bg-brand text-brand-contrast'
          )}
        >
          <Plus className={cn('h-5 w-5 stroke-[2.2] transition-transform duration-200 motion-reduce:transition-none', open && 'rotate-45')} aria-hidden />
        </button>
      </div>
    </>
  );
};

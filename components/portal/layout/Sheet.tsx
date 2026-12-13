'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronRight, X, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/core/utils';
import { EASE_EDITORIAL } from '@/components/portal/ui/Motion';
import { GamosaBorder } from '@/components/portal/patterns';

/** A panel that rises from the bottom of the screen (phones and tablets). Drag it down to close. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [open, onClose]);

  // Rendered at the end of <body>, so a sheet opened from inside the top bar
  // (the bell) still covers the floating tab bar instead of sliding under it.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-[rgb(28_19_12/0.5)]"
            aria-hidden
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ duration: 0.3, ease: EASE_EDITORIAL }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => (info.offset.y > 90 || info.velocity.y > 500) && onClose()}
            className="absolute inset-x-0 bottom-0 mx-auto flex max-h-[82vh] max-w-lg flex-col overflow-hidden rounded-t-[22px] bg-surface-raised shadow-e-4"
          >
            <GamosaBorder />
            <div className="shrink-0 cursor-grab px-5 pb-2 pt-2.5 active:cursor-grabbing">
              <span className="mx-auto block h-1.5 w-10 rounded-full bg-[rgb(var(--hairline-strong))]" aria-hidden />
              <div className="mt-3 flex items-center justify-between gap-3">
                <h2 className="font-display text-[1.25rem] text-ink">{title}</h2>
                <button type="button" onClick={onClose} aria-label="Close" className="grid h-10 w-10 place-items-center rounded-full bg-surface-sunken text-ink-muted">
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-[calc(env(safe-area-inset-bottom)+1rem)]">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}

/** One row in a sheet or menu: icon, name, and an arrow (or a count). */
export function SheetLink({
  href,
  icon: Icon,
  label,
  active,
  badge,
  onClick,
}: {
  href: string;
  icon: LucideIcon;
  label: string;
  active?: boolean;
  badge?: number;
  onClick?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex min-h-12 items-center gap-3 rounded-xl px-3 text-[0.9375rem] font-semibold transition-colors hover:bg-surface-sunken',
        active ? 'bg-brand-soft text-brand' : 'text-ink'
      )}
    >
      <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-lg', active ? 'bg-surface-raised' : 'bg-surface-sunken')}>
        <Icon className="h-[18px] w-[18px]" aria-hidden />
      </span>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {badge ? (
        <span className="grid h-5 min-w-5 place-items-center rounded-full bg-signal-danger px-1.5 text-[0.6875rem] font-bold text-white">{badge > 99 ? '99+' : badge}</span>
      ) : (
        <ChevronRight className="h-4 w-4 text-ink-faint" aria-hidden />
      )}
    </Link>
  );
}

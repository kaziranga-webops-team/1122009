'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/core/utils';
import { AlpanaCorner } from '@/components/portal/patterns/FloorArt';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl';
}

const widths = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  '2xl': 'max-w-2xl',
  '3xl': 'max-w-3xl',
};

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  footer,
  maxWidth = 'md',
}) => {
  const panelRef = useRef<HTMLDivElement>(null);
  // The page's body only exists in the browser; render nothing until then.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const reduce = useReducedMotion();

  // Callers pass a fresh `onClose` on every render (an inline arrow). Reading
  // it through a ref keeps the effect below tied to opening and closing only:
  // when it re-ran on each keystroke, its cleanup handed focus back to the
  // button that opened the dialog, so every field lost focus after one letter.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseRef.current();
        return;
      }
      // Keep focus inside the dialog while it is open.
      if (e.key === 'Tab' && panelRef.current) {
        const focusable = panelRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener('keydown', handleKeyDown);
      previouslyFocused?.focus?.();
    };
  }, [isOpen]);

  // Drawn at the end of the page, not where it is used: a card that moves on
  // hover would otherwise trap it, and the cards after it would cover it.
  if (!mounted) return null;
  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          {/* No backdrop blur: blurring the whole page behind a sheet is the
              most expensive paint on a phone. A warm ink wash instead. */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 bg-[rgb(28_19_12/0.55)] dark:bg-[rgb(3_5_12/0.7)]"
            onClick={onClose}
            aria-hidden
          />

          <div className="flex min-h-full items-end sm:items-center justify-center p-0 sm:p-6">
            {/* A paper sheet laid on the table: drops in a little turned and
                settles with a spring (transform/opacity only). */}
            <motion.div
              ref={panelRef}
              role="dialog"
              aria-modal="true"
              aria-label={title}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.985 }}
              animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.99 }}
              transition={
                reduce
                  ? { duration: 0.12 }
                  : { duration: 0.22, ease: [0.22, 1, 0.36, 1] }
              }
              className={cn(
                'relative isolate w-full text-left z-10',
                'bg-surface-overlay border border-hairline-strong shadow-e-4',
                'rounded-t-[1.1rem] sm:rounded-[0.9rem] overflow-hidden',
                'max-h-[92vh] sm:max-h-[88vh] flex flex-col',
                widths[maxWidth]
              )}
            >
              {/* the woven gamosa edge along the top of the sheet */}
              <div className="ed-gamosa shrink-0" aria-hidden />
              <AlpanaCorner corner="bl" size={34} className="pointer-events-none absolute bottom-2 left-2 -z-10 opacity-40" />
              <AlpanaCorner corner="br" size={34} className="pointer-events-none absolute bottom-2 right-2 -z-10 opacity-40" />

              <div className="relative shrink-0 px-6 pt-4 pb-4 flex items-start justify-between gap-4 border-b border-hairline">
                <div className="min-w-0 space-y-1">
                  <h3 className="font-display text-title text-ink leading-tight">{title}</h3>
                  {subtitle && (
                    <p className="text-caption text-ink-muted leading-snug">{subtitle}</p>
                  )}
                </div>
                <button
                  onClick={onClose}
                  aria-label="Close dialog"
                  className="group shrink-0 grid place-items-center h-10 w-10 -mr-2 -mt-1 rounded-full text-ink-muted hover:text-ink hover:bg-surface-sunken transition-colors"
                >
                  <X className="w-5 h-5 transition-transform duration-200 group-hover:rotate-90" />
                </button>
              </div>

              <div className="px-6 py-5 overflow-y-auto grow">{children}</div>

              {footer && (
                <div className="shrink-0 px-6 py-4 border-t border-dashed border-hairline-strong bg-surface-sunken/70 flex items-center justify-end gap-3">
                  {footer}
                </div>
              )}
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
};

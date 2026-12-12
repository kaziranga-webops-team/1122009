'use client';

import React, { useEffect, useRef } from 'react';
import { X, SlidersHorizontal, Check } from 'lucide-react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Button } from './Button';
import { cn } from '@/lib/core/utils';

export interface FilterModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  activeFilterCount?: number;
  onReset?: () => void;
  resultsCount?: number;
  countLabel?: string;
  children: React.ReactNode;
}

export const FilterModal: React.FC<FilterModalProps> = ({
  isOpen,
  onClose,
  title = 'Filter options',
  activeFilterCount = 0,
  onReset,
  resultsCount,
  countLabel = 'results',
  children,
}) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-[rgb(28_19_12/0.55)] dark:bg-[rgb(3_5_12/0.7)]"
          />

          {/* Dialog Panel: Bottom-sheet on mobile, centered modal on sm+ */}
          <motion.div
            ref={panelRef}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 28, rotate: -1.2, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, rotate: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.98 }}
            transition={reduce ? { duration: 0.12 } : { type: 'spring', stiffness: 420, damping: 32, mass: 0.8 }}
            className={cn(
              'relative w-full max-w-lg max-h-[85vh] flex flex-col',
              'bg-surface-overlay border border-hairline-strong',
              'rounded-t-[1.1rem] sm:rounded-[0.9rem] shadow-e-4 overflow-hidden'
            )}
          >
            <div className="ed-mekhela shrink-0" aria-hidden />
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-hairline">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full border-[1.5px] border-current text-brand grid place-items-center">
                  <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="font-display text-title-sm text-ink">{title}</h3>
                  {activeFilterCount > 0 && (
                    <p className="ed-label text-[0.66rem] text-brand">
                      {activeFilterCount} active filter{activeFilterCount > 1 ? 's' : ''}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                {activeFilterCount > 0 && onReset && (
                  <button
                    type="button"
                    onClick={onReset}
                    className="ed-label text-[0.66rem] text-ink-muted hover:text-signal-danger transition-colors px-2.5 py-2 rounded-md hover:bg-surface-sunken"
                  >
                    Reset all
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close filters"
                  className="grid place-items-center h-10 w-10 -mr-2 rounded-full text-ink-muted hover:text-ink hover:bg-surface-sunken transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Scrollable Filter Content */}
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
              {children}
            </div>

            {/* Footer */}
            <div className="px-5 py-3.5 border-t border-dashed border-hairline-strong bg-surface-sunken/70 flex items-center justify-between gap-3">
              <div className="text-caption text-ink-muted">
                {typeof resultsCount === 'number' && (
                  <span>
                    <strong className="font-semibold text-ink">{resultsCount}</strong> {countLabel}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="primary"
                  size="md"
                  onClick={onClose}
                  rightIcon={<Check className="w-3.5 h-3.5" />}
                >
                  Show results
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

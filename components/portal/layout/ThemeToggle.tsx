'use client';

import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/core/utils';
import { useThemeSwitch } from './useThemeSwitch';

/** The theme switch as an icon button, for the top bar. */
export const ThemeToggle: React.FC<{ className?: string }> = ({ className }) => {
  const { isDark, ready, toggle } = useThemeSwitch();

  if (!ready) return <div className={cn('w-11 h-11 rounded-[10px]', className)} />;

  const label = isDark ? 'Switch to light theme' : 'Switch to dark theme';
  return (
    <button
      type="button"
      onClick={toggle}
      title={label}
      aria-label={label}
      className={cn('relative w-11 h-11 grid place-items-center rounded-[10px] overflow-hidden text-ink hover:bg-surface-sunken transition-colors', className)}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={isDark ? 'sun' : 'moon'}
          initial={{ opacity: 0, rotate: -60, scale: 0.6 }}
          animate={{ opacity: 1, rotate: 0, scale: 1 }}
          exit={{ opacity: 0, rotate: 60, scale: 0.6 }}
          transition={{ duration: 0.22 }}
          className="absolute inset-0 grid place-items-center"
        >
          {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
        </motion.span>
      </AnimatePresence>
    </button>
  );
};

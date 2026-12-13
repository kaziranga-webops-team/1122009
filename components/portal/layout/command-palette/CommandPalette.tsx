'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search } from 'lucide-react';
import { EASE_EDITORIAL } from '@/components/portal/ui/Motion';
import { useCommands } from './useCommands';
import { usePaletteKeyboard } from './usePaletteKeyboard';
import { CommandRow } from './CommandRow';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Focus input on open
  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  const commands = useCommands(onClose);

  const filteredCommands = useMemo(() => {
    if (!query.trim()) return commands;
    const q = query.toLowerCase();
    return commands.filter((cmd) => {
      const matchLabel = cmd.label.toLowerCase().includes(q);
      const matchCat = cmd.category.toLowerCase().includes(q);
      const matchKeywords = (cmd.keywords || []).some((kw) => kw.toLowerCase().includes(q));
      return matchLabel || matchCat || matchKeywords;
    });
  }, [commands, query]);

  usePaletteKeyboard({ isOpen, filteredCommands, selectedIndex, setSelectedIndex, onClose, listRef });

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-stage/70 backdrop-blur-md"
            onClick={onClose}
            aria-hidden
          />

          <div className="flex min-h-full items-start justify-center p-4 pt-16 sm:pt-24">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: -16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: -16 }}
              transition={{ duration: 0.25, ease: EASE_EDITORIAL }}
              role="dialog"
              aria-modal="true"
              aria-label="Command Palette"
              className="relative w-full max-w-xl rounded-2xl bg-surface-overlay border border-hairline shadow-e-4 overflow-hidden z-10 flex flex-col"
            >
              {/* Search input header */}
              <div className="relative flex items-center px-4 py-3.5 border-b border-hairline">
                <Search className="w-5 h-5 text-ink-faint shrink-0 mr-3" aria-hidden />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setSelectedIndex(0);
                  }}
                  placeholder="Type a command or search events..."
                  className="w-full bg-transparent text-ink placeholder:text-ink-faint text-body focus:outline-none"
                />
                <kbd className="hidden sm:inline-flex items-center px-2 py-0.5 rounded text-[0.6875rem] font-mono bg-surface-sunken border border-hairline text-ink-muted shrink-0">
                  ESC
                </kbd>
              </div>

              {/* Commands list */}
              <div ref={listRef} className="max-h-80 overflow-y-auto p-2 space-y-1">
                {filteredCommands.length === 0 ? (
                  <div className="py-8 text-center text-caption text-ink-faint">
                    No results found for &ldquo;{query}&rdquo;
                  </div>
                ) : (
                  filteredCommands.map((cmd, idx) => (
                    <CommandRow
                      key={cmd.id}
                      cmd={cmd}
                      isSelected={idx === selectedIndex}
                      onHover={() => setSelectedIndex(idx)}
                    />
                  ))
                )}
              </div>

              {/* Footer tip */}
              <div className="px-4 py-2.5 bg-surface-sunken border-t border-hairline flex items-center justify-between text-micro text-ink-faint">
                <div className="flex items-center gap-3">
                  <span>
                    <kbd className="font-mono font-bold">↑↓</kbd> navigate
                  </span>
                  <span>
                    <kbd className="font-mono font-bold">↵</kbd> select
                  </span>
                </div>
                <span>Kaziranga House</span>
              </div>
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
};

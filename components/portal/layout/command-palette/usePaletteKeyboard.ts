'use client';

import { useEffect, type Dispatch, type RefObject, type SetStateAction } from 'react';
import type { CommandItem } from './types';

interface UsePaletteKeyboardArgs {
  isOpen: boolean;
  filteredCommands: CommandItem[];
  selectedIndex: number;
  setSelectedIndex: Dispatch<SetStateAction<number>>;
  onClose: () => void;
  listRef: RefObject<HTMLDivElement | null>;
}

/** Arrow keys move through the list, Enter runs the selected command, Escape closes. */
export function usePaletteKeyboard({
  isOpen,
  filteredCommands,
  selectedIndex,
  setSelectedIndex,
  onClose,
  listRef,
}: UsePaletteKeyboardArgs) {
  // Handle keyboard navigation inside command list
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % Math.max(1, filteredCommands.length));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + filteredCommands.length) % Math.max(1, filteredCommands.length));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (filteredCommands[selectedIndex]) {
          filteredCommands[selectedIndex].onSelect();
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, filteredCommands, selectedIndex, onClose]);

  // Ensure active element stays in view
  useEffect(() => {
    const activeEl = listRef.current?.querySelector('[data-selected="true"]');
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [selectedIndex]);
}

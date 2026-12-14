'use client';

import { cn } from '@/lib/core/utils';
import type { CommandItem } from './types';

interface CommandRowProps {
  cmd: CommandItem;
  isSelected: boolean;
  onHover: () => void;
}

/** One result: its icon and name, and a quiet hint on the right from tablets up. */
export function CommandRow({ cmd, isSelected, onHover }: CommandRowProps) {
  const Icon = cmd.icon;

  return (
    <button
      type="button"
      data-selected={isSelected}
      onClick={cmd.onSelect}
      onMouseEnter={onHover}
      className={cn(
        'w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-left transition-colors',
        isSelected
          ? 'bg-brand/10 text-ink'
          : 'text-ink hover:bg-surface-sunken'
      )}
    >
      <div className="flex items-center gap-3 min-w-0">
        <Icon
          className={cn(
            'w-4 h-4 shrink-0',
            isSelected ? 'text-brand' : 'text-ink-faint'
          )}
        />
        <span className="text-caption font-semibold truncate">
          {cmd.label}
        </span>
      </div>

      {/* Kept quiet: the icon and the name lead; a short hint shows from tablets up. */}
      {cmd.hint && (
        <span
          className={cn(
            'hidden sm:block shrink-0 text-micro truncate max-w-[160px]',
            'text-ink-faint'
          )}
        >
          {cmd.hint}
        </span>
      )}
    </button>
  );
}

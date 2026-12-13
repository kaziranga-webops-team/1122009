'use client';

import { cn } from '@/lib/core/utils';
import type { CommandItem } from './types';

interface CommandRowProps {
  cmd: CommandItem;
  isSelected: boolean;
  onHover: () => void;
}

/** One command in the list: icon and label on the left, hint and category on the right. */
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
          ? 'bg-brand text-brand-contrast dark:bg-brand/20 dark:text-brand'
          : 'text-ink hover:bg-surface-sunken'
      )}
    >
      <div className="flex items-center gap-3 min-w-0">
        <Icon
          className={cn(
            'w-4 h-4 shrink-0',
            isSelected ? 'text-brand-contrast dark:text-brand' : 'text-ink-faint'
          )}
        />
        <span className="text-caption font-semibold truncate">
          {cmd.label}
        </span>
      </div>

      {/* Phones: the name comes first; the hint and group show from tablets up. */}
      <div className="hidden sm:flex items-center gap-2 shrink-0">
        {cmd.hint && (
          <span
            className={cn(
              'text-micro truncate max-w-[140px]',
              isSelected ? 'text-brand-contrast/80 dark:text-brand/80' : 'text-ink-faint'
            )}
          >
            {cmd.hint}
          </span>
        )}
        <span
          className={cn(
            'px-2 py-0.5 rounded text-[0.625rem] font-display font-bold uppercase tracking-wider',
            isSelected
              ? 'bg-black/20 text-brand-contrast dark:bg-brand/30 dark:text-brand'
              : 'bg-surface-sunken text-ink-faint'
          )}
        >
          {cmd.category}
        </span>
      </div>
    </button>
  );
}

'use client';

/**
 * <CommandButton> — opens the command palette (after KokonutUI
 * command-button, MIT). Looks like a search field on a signboard with
 * typewriter keycaps (⌘ K on Apple, Ctrl K elsewhere). Clicking dispatches
 * `window` event 'open-command-palette', which AppShell already listens for.
 *
 * `compact` renders a 44px icon-only button (phones / tight bars).
 */

import React from 'react';
import { Search } from '@/components/icons/animated/search';
import { AnimateIcon } from '@/components/icons/animated/icon';
import { cn } from '@/lib/core/utils';
import { BODY } from './shared';
import { KeyCombo, useModKey } from './CommandPalettePieces';

export interface CommandButtonProps {
  label?: string;
  compact?: boolean;
  className?: string;
}

export function openCommandPalette() {
  window.dispatchEvent(new CustomEvent('open-command-palette'));
}

export function CommandButton({ label = 'Search the portal', compact = false, className }: CommandButtonProps) {
  const mod = useModKey();
  if (compact) {
    return (
      <AnimateIcon animateOnHover asChild>
      <button
        type="button"
        onClick={openCommandPalette}
        aria-label={`${label} (${mod} K)`}
        aria-keyshortcuts={mod === '⌘' ? 'Meta+K' : 'Control+K'}
        className={cn(
          'grid h-11 w-11 place-items-center rounded-full text-ink transition-colors hover:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--brand))]',
          className
        )}
      >
        <Search size={20} aria-hidden />
      </button>
      </AnimateIcon>
    );
  }
  return (
    <AnimateIcon animateOnHover asChild>
    <button
      type="button"
      onClick={openCommandPalette}
      aria-keyshortcuts={mod === '⌘' ? 'Meta+K' : 'Control+K'}
      className={cn(
        'group relative flex h-11 w-full min-w-[12rem] max-w-[22rem] items-center gap-2.5 rounded-[8px] border border-hairline bg-surface-raised pl-3 pr-2 text-left text-ink-muted transition-colors hover:border-hairline-strong hover:text-ink',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--brand))]',
        className
      )}
    >
      {/* a painted pinstripe, like the border on a shop board */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-[3px] rounded-[5px] border border-dashed border-[var(--kz-brass,#9c5d14)] opacity-30" />
      <Search size={18} aria-hidden className="relative shrink-0" />
      <span className={cn(BODY, 'relative flex-1 truncate text-[0.9rem]')}>{label}</span>
      <KeyCombo keys={[mod, 'K']} className="relative shrink-0" />
    </button>
    </AnimateIcon>
  );
}

export default CommandButton;

import { cn } from '@/lib/core/utils';

/**
 * The one look for switching between screens or parts of a screen (the
 * management tab row, a form's Questions / Responses / Settings): a plain
 * raised bar, the current tab a solid block in it. On phones only the current
 * tab shows its icon, so four fit side by side.
 *
 * Radii: bar 12px, 4px inset, so tabs 8px.
 */
export const TAB_BAR = 'flex items-center gap-1 overflow-x-auto no-scrollbar rounded-[12px] border border-hairline bg-surface-raised p-1 max-sm:gap-0';

export const tabClass = (on: boolean) =>
  cn(
    'group/tab inline-flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-[8px] px-2 text-[0.8125rem] font-semibold transition-colors sm:gap-2 sm:px-4 sm:text-[0.875rem]',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand',
    on ? 'bg-brand text-brand-contrast' : 'text-ink-muted hover:bg-surface-sunken hover:text-ink'
  );

export const tabIconClass = (on: boolean) => cn('h-4 w-4 shrink-0', !on && 'hidden sm:block');

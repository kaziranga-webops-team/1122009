'use client';

/**
 * Command-palette pieces for components/portal/layout/command-palette/CommandPalette.tsx
 * (owned by the shell agent). Presentational only — the palette keeps its own
 * state, filtering and keyboard handling. Swap its markup for these:
 *
 *   <PaletteFrame>                 the floating sheet: gamosa head band, soft shadow
 *     <PaletteSearchRow ...>       search icon + your <input> + Esc keycap
 *     <PaletteList>                scroll area
 *       <PaletteSectionHeader>     "Navigation" with a kolam rule
 *       <PaletteResultRow selected icon label hint category onClick ... />
 *       <PaletteEmpty query />     nothing found, with an alpana corner
 *     </PaletteList>
 *     <PaletteFooter />            ↑↓ navigate · ↵ select · esc close
 *   </PaletteFrame>
 *
 * <Keycap> and <KeyCombo> are also used by <CommandButton>.
 */

import React, { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/core/utils';
import { BODY, SIGN, SOFT_SHADOW } from './shared';
import { AlpanaCorner } from '@/components/portal/fx/ornament/AlpanaCorner';
import { KolamRule } from '@/components/portal/fx/ornament/KolamRule';
import { WeaveBand } from '@/components/portal/fx/ornament/WeaveBand';
import { Rhino } from '@/components/portal/patterns/SpotMotifs';

/* ─── Keycaps ────────────────────────────────────────────────────────── */

/** A chunky typewriter keycap. */
export function Keycap({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <kbd
      className={cn(
        SIGN,
        'inline-grid h-[22px] min-w-[22px] place-items-center rounded-[5px] border border-hairline-strong bg-surface-raised px-1.5 text-[0.66rem] leading-none text-ink',
        'shadow-[inset_0_-2px_0_rgb(var(--ink)/0.14)]',
        className
      )}
    >
      {children}
    </kbd>
  );
}

/** Several keycaps: <KeyCombo keys={['⌘','K']} />. */
export function KeyCombo({ keys, className }: { keys: ReactNode[]; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1', className)}>
      {keys.map((k, i) => (
        <Keycap key={i}>{k}</Keycap>
      ))}
    </span>
  );
}

/** "⌘" on Apple devices, "Ctrl" elsewhere (false during SSR → "Ctrl"). */
export function useModKey(): string {
  const [mac, setMac] = React.useState(false);
  React.useEffect(() => {
    const p =
      (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ??
      navigator.platform ??
      '';
    setMac(/mac|iphone|ipad|ipod/i.test(p));
  }, []);
  return mac ? '⌘' : 'Ctrl';
}

/* ─── Frame ──────────────────────────────────────────────────────────── */

export function PaletteFrame({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn('relative flex w-full max-w-xl flex-col overflow-hidden rounded-[12px] border border-hairline bg-surface-overlay text-ink', className)}
      style={{ boxShadow: SOFT_SHADOW }}
    >
      <WeaveBand kind="gamosa" thickness={10} />
      <AlpanaCorner corner="br" size={84} className="absolute bottom-0 right-0 text-[var(--kz-brass,#9c5d14)] opacity-[0.12]" />
      {children}
    </div>
  );
}

export function PaletteSearchRow({
  icon,
  children,
  hint = 'esc',
  className,
}: {
  icon?: ReactNode;
  /** Your <input>. Give it: className="w-full bg-transparent text-ink placeholder:text-ink-faint focus:outline-none". */
  children: ReactNode;
  hint?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('relative flex items-center gap-3 border-b border-dashed border-hairline-strong px-4 py-3.5', className)}>
      {icon && <span className="shrink-0 text-ink-faint">{icon}</span>}
      <div className={cn(BODY, 'min-w-0 flex-1 text-[1rem]')}>{children}</div>
      {hint && (
        <span className="hidden shrink-0 sm:inline-flex">
          <Keycap>{hint}</Keycap>
        </span>
      )}
    </div>
  );
}

export const PaletteList = forwardRef<HTMLDivElement, { children: ReactNode; className?: string; id?: string; role?: string }>(
  function PaletteList({ children, className, ...rest }, ref) {
    return (
      <div ref={ref} className={cn('relative max-h-80 overflow-y-auto overscroll-contain p-2', className)} {...rest}>
        {children}
      </div>
    );
  }
);

export function PaletteSectionHeader({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('flex items-center gap-3 px-2.5 pb-1.5 pt-3 first:pt-1', className)} role="presentation">
      <span className={cn(SIGN, 'shrink-0 text-[0.62rem] text-[var(--kz-red,#c8102e)] dark:text-[var(--kz-marigold,#f6b51e)]')}>
        {children}
      </span>
      <KolamRule className="flex-1 text-ink-faint opacity-60" />
    </div>
  );
}

export interface PaletteResultRowProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  selected?: boolean;
  icon?: ReactNode;
  label: ReactNode;
  hint?: ReactNode;
  category?: ReactNode;
  /** Keycaps shown on the right instead of / next to the category. */
  shortcut?: ReactNode[];
}

/**
 * One result. The selected row gets a painted gamosa-red ground with a
 * marigold tick-mark on the left edge (no animation: it moves with the
 * keyboard, so it must feel instant).
 */
export const PaletteResultRow = forwardRef<HTMLButtonElement, PaletteResultRowProps>(function PaletteResultRow(
  { selected, icon, label, hint, category, shortcut, className, ...rest },
  ref
) {
  return (
    <button
      ref={ref}
      type="button"
      data-selected={selected || undefined}
      className={cn(
        'relative flex min-h-11 w-full items-center justify-between gap-3 rounded-[8px] px-3.5 py-2 text-left',
        selected ? 'bg-[var(--kz-red,#c8102e)] text-white' : 'text-ink hover:bg-surface-sunken',
        className
      )}
      {...rest}
    >
      {selected && (
        <span aria-hidden="true" className="absolute inset-y-2 left-1 w-[3px] rounded-full bg-[var(--kz-marigold,#f6b51e)]" />
      )}
      <span className="flex min-w-0 items-center gap-3">
        {icon && <span className={cn('grid h-5 w-5 shrink-0 place-items-center', selected ? 'text-white' : 'text-ink-faint')}>{icon}</span>}
        <span className={cn(BODY, 'truncate text-[0.92rem] font-semibold')}>{label}</span>
      </span>
      <span className="flex shrink-0 items-center gap-2">
        {hint && (
          <span className={cn(BODY, 'hidden max-w-[140px] truncate text-[0.75rem] sm:inline', selected ? 'text-white/80' : 'text-ink-faint')}>
            {hint}
          </span>
        )}
        {shortcut && <KeyCombo keys={shortcut} />}
        {category && (
          <span
            className={cn(
              SIGN,
              'rounded-[3px] border px-1.5 py-0.5 text-[0.56rem]',
              selected ? 'border-white/50 text-white' : 'border-hairline-strong text-ink-faint'
            )}
          >
            {category}
          </span>
        )}
      </span>
    </button>
  );
});

export function PaletteEmpty({ query, children, className }: { query?: string; children?: ReactNode; className?: string }) {
  return (
    <div className={cn('relative grid place-items-center gap-1 px-6 py-10 text-center', className)}>
      <AlpanaCorner corner="tl" size={48} className="absolute left-2 top-2 text-[var(--kz-marigold,#f6b51e)] opacity-60" />
      <AlpanaCorner corner="br" size={48} className="absolute bottom-2 right-2 text-[var(--kz-marigold,#f6b51e)] opacity-60" />
      <Rhino size={56} className="mb-1" />
      <p className="font-display text-[1.1rem] text-ink">Nothing on this line</p>
      <p className={cn(BODY, 'text-[0.85rem] text-ink-muted')}>
        {children ?? (query ? <>No stop called &ldquo;{query}&rdquo;. Try another word.</> : 'Type to search the portal.')}
      </p>
    </div>
  );
}

export function PaletteFooter({ right = 'Kaziranga House', className }: { right?: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        SIGN,
        'flex items-center justify-between gap-3 border-t border-dashed border-hairline-strong bg-surface-sunken px-4 py-2.5 text-[0.6rem] text-ink-faint',
        className
      )}
    >
      <span className="flex items-center gap-3">
        <span className="inline-flex items-center gap-1.5">
          <KeyCombo keys={['↑', '↓']} /> navigate
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Keycap>↵</Keycap> select
        </span>
        <span className="hidden items-center gap-1.5 sm:inline-flex">
          <Keycap>esc</Keycap> close
        </span>
      </span>
      <span className="truncate">{right}</span>
    </div>
  );
}

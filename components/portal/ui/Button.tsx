import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/core/utils';

type Variant = 'primary' | 'accent' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'link';
type Size = 'sm' | 'md' | 'lg' | 'xl' | 'icon';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
}

/*
 * A painted signboard (.ed-btn in app/styles/portal/retro.css): Akasha capitals on a plate
 * with cut corners. The plate is a ::before layer, so its colour is set
 * through --btn-face / --btn-edge.
 *
 * Only `primary` carries the offset-print block (the signature shadow) and
 * presses into it: it is the one obvious action on a screen (Hick, Von
 * Restorff). Everything else is flat paint or a painted outline.
 */
const variants: Record<Variant, string> = {
  primary:
    'ed-btn text-brand-contrast [--btn-face:rgb(var(--brand))] ' +
    'hover:[--btn-face:rgb(var(--forest-deep))] dark:hover:[--btn-face:rgb(var(--brass-light))]',
  accent:
    'ed-btn text-accent-contrast [--btn-face:rgb(var(--accent-vivid))] hover:[--btn-face:rgb(var(--signal-danger))]',
  secondary:
    'ed-btn text-ink [--btn-face:rgb(var(--surface-raised))] [--btn-edge:rgb(var(--ink)/0.7)] ' +
    'hover:[--btn-face:rgb(var(--surface-sunken))] hover:[--btn-edge:rgb(var(--ink))]',
  outline:
    'ed-btn text-ink [--btn-edge:rgb(var(--ink)/0.45)] hover:[--btn-edge:rgb(var(--ink))] hover:[--btn-face:rgb(var(--ink)/0.05)]',
  ghost: 'rounded-md text-ink-muted bg-transparent hover:bg-surface-sunken hover:text-ink font-sign uppercase tracking-[0.08em]',
  danger:
    'ed-btn text-signal-contrast [--btn-face:rgb(var(--signal-danger))] hover:[--btn-face:rgb(var(--gamosa))] dark:hover:[--btn-face:rgb(255_150_150)]',
  link: 'text-accent bg-transparent underline-offset-4 decoration-2 hover:underline p-0 h-auto shadow-none font-semibold',
};

// Every size is at least 40px tall on phones (Fitts); text sits a hair low
// in Akasha, so the top padding is slightly larger.
const sizes: Record<Size, string> = {
  sm: 'ed-btn--sm h-10 md:h-9 px-3.5 pt-[0.1em] text-[0.72rem] gap-1.5',
  md: 'h-11 px-5 pt-[0.12em] text-[0.8rem] gap-2',
  lg: 'ed-btn--lg h-12 px-6 pt-[0.12em] text-[0.88rem] gap-2.5',
  xl: 'ed-btn--lg h-14 px-8 pt-[0.12em] text-[1rem] gap-3',
  icon: 'ed-btn--sm h-10 w-10 p-0 gap-0',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      children,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      leftIcon,
      rightIcon,
      fullWidth = false,
      className,
      disabled,
      ...props
    },
    ref
  ) => (
    <button
      ref={ref}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={cn(
        'relative inline-flex items-center justify-center whitespace-nowrap select-none',
        'transition-[transform,color,background-color] duration-150 ease-editorial',
        'disabled:opacity-50 disabled:pointer-events-none',
        variant !== 'link' && sizes[size],
        variants[variant],
        fullWidth && 'w-full',
        className
      )}
      {...props}
    >
      {isLoading ? <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden /> : leftIcon}
      {children != null && children !== false && <span>{children}</span>}
      {!isLoading && rightIcon}
    </button>
  )
);

Button.displayName = 'Button';

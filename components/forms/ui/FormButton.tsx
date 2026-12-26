'use client';

import React from 'react';
import Link from 'next/link';
import { cn } from '@/lib/core/utils';

type Variant = 'brand' | 'solid' | 'outline' | 'quiet';
type Size = 'md' | 'lg';

/**
 * The forms' one button family, used on the fill page and in the builder.
 *
 * brand    the form's own colour: the main action while filling a form in
 *          (Start, OK, Send).
 * solid    deep ink with cream text: the one main action of the builder (Publish).
 *          On cream paper it is the strongest contrast there is, like a
 *          letterpress stamp, and it never competes with the portal's green.
 * outline  a hairline frame: the second action (Copy link, Go to the portal).
 * quiet    no frame until hover: small helpers (Clear form, Preview).
 *
 * Labels use leading-none in a fixed-height flex box, so the text is
 * centred to the pixel (measured: 12px above and below at lg). Radius 12px (lg) and 8px
 * (md), from the portal's scale. Hover moves the trailing arrow a little.
 */
const base =
  'group/btn inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap font-semibold leading-none transition-[background-color,border-color,color,box-shadow] duration-150 ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:pointer-events-none disabled:opacity-50';

const variants: Record<Variant, string> = {
  brand: 'bg-brand text-brand-contrast shadow-[0_1px_2px_rgb(28_19_12/0.18)] hover:bg-brand/90',
  solid: 'bg-ink text-surface shadow-[0_1px_0_rgb(255_255_255/0.08)_inset,0_1px_2px_rgb(28_19_12/0.18)] hover:bg-ink/90',
  outline: 'border border-hairline-strong bg-surface-raised text-ink hover:border-ink/40 hover:bg-surface-sunken',
  quiet: 'text-ink-muted hover:bg-surface-sunken hover:text-ink',
};

const sizes: Record<Size, string> = {
  md: 'h-10 rounded-[8px] px-3.5 text-[0.875rem]',
  lg: 'h-12 rounded-[12px] px-5 text-[1rem]',
};

export function formButtonClass(variant: Variant = 'solid', size: Size = 'lg', className?: string) {
  return cn(base, variants[variant], sizes[size], className);
}

/** The label, centred in the button; a trailing icon nudges right on hover. */
function Inner({ children, icon: Icon, trailing: Trailing }: { children: React.ReactNode; icon?: React.ElementType; trailing?: React.ElementType }) {
  return (
    <>
      {Icon && <Icon className="h-4 w-4 shrink-0" aria-hidden />}
      <span>{children}</span>
      {Trailing && <Trailing className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover/btn:translate-x-0.5 motion-reduce:transition-none" aria-hidden />}
    </>
  );
}

type Common = { variant?: Variant; size?: Size; icon?: React.ElementType; trailing?: React.ElementType; className?: string; children: React.ReactNode };

export const FormButton: React.FC<Common & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'>> = ({ variant = 'solid', size = 'lg', icon, trailing, className, children, type = 'button', ...rest }) => (
  <button type={type} className={formButtonClass(variant, size, className)} {...rest}>
    <Inner icon={icon} trailing={trailing}>{children}</Inner>
  </button>
);

export const FormButtonLink: React.FC<Common & { href: string; external?: boolean; onClick?: () => void }> = ({ variant = 'solid', size = 'lg', icon, trailing, className, children, href, external, onClick }) =>
  external ? (
    <a href={href} target="_blank" rel="noopener noreferrer" onClick={onClick} className={formButtonClass(variant, size, className)}>
      <Inner icon={icon} trailing={trailing}>{children}</Inner>
    </a>
  ) : (
    <Link href={href} onClick={onClick} className={formButtonClass(variant, size, className)}>
      <Inner icon={icon} trailing={trailing}>{children}</Inner>
    </Link>
  );

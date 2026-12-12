import React from 'react';
import { cn } from '@/lib/core/utils';
import { CornerOrnaments } from '@/components/portal/patterns/FloorArt';

type Variant = 'default' | 'raised' | 'sunken' | 'outline' | 'stage' | 'ghost';
type Elevation = 0 | 1 | 2 | 3 | 4;
type Ornament = 'none' | 'corners' | 'gamosa' | 'mekhela' | 'ticket' | 'jaali';

interface CardProps extends React.HTMLAttributes<HTMLElement> {
  variant?: Variant;
  elevation?: Elevation;
  hoverable?: boolean;
  /** Renders a coloured rule down the left edge. */
  accent?: 'brand' | 'accent' | 'danger' | 'none';
  as?: 'div' | 'article' | 'section' | 'li';
  /**
   * A quiet trim. Default 'none': cards are calm so the page header can be
   * the one strong pattern moment.
   *   corners  two alpana corners, faint, behind the content
   *   gamosa   a woven red stripe along the top edge
   *   mekhela  a muga-gold mekhela border along the top edge
   *   ticket   railway-ticket notches on both sides (sits on bg-surface)
   *   jaali    a faint lattice screen fading in from the right
   */
  ornament?: Ornament;
  /**
   * The offset-print signature: an ink rule and a hard shadow block. For
   * the ONE featured item on a screen (the member pass, the next event).
   */
  signature?: boolean;
}

/* eslint-disable @typescript-eslint/no-explicit-any */

// Flat paper: a hairline and a fill, no gradients.
const variants: Record<Variant, string> = {
  default: 'bg-surface-raised border border-hairline-strong/80',
  raised: 'bg-surface-overlay border border-hairline-strong',
  sunken: 'bg-surface-sunken border border-hairline',
  outline: 'bg-transparent border border-hairline-strong',
  stage: 'bg-surface-sunken border border-hairline text-ink',
  ghost: 'bg-transparent border-0',
};

// e-1/e-2 are near-flat by design (see app/styles/portal/tokens.css); 3/4 are for floating.
const elevations: Record<Elevation, string> = {
  0: '',
  1: 'shadow-e-1',
  2: 'shadow-e-2',
  3: 'shadow-e-3',
  4: 'shadow-e-4',
};

const accents = {
  none: '',
  brand: 'before:bg-brand',
  accent: 'before:bg-accent',
  danger: 'before:bg-signal-danger',
};

function Trim({ ornament }: { ornament: Ornament }) {
  switch (ornament) {
    case 'corners':
      return <CornerOrnaments corners={2} size={26} inset={5} opacity={0.5} />;
    case 'gamosa':
      return <span aria-hidden className="ed-gamosa-stripe pointer-events-none absolute inset-x-0 top-0 z-10" />;
    case 'mekhela':
      return <span aria-hidden className="ed-mekhela pointer-events-none absolute inset-x-0 top-0 z-10 !h-3 [background-size:20px_12px]" />;
    case 'jaali':
      return <span aria-hidden className="ed-jaali ed-fade-mask pointer-events-none absolute inset-0 -z-10" />;
    case 'ticket':
      return (
        <>
          <span aria-hidden className="pointer-events-none absolute -left-2.5 top-1/2 z-10 h-5 w-5 -translate-y-1/2 rounded-full border border-hairline-strong bg-surface" />
          <span aria-hidden className="pointer-events-none absolute -right-2.5 top-1/2 z-10 h-5 w-5 -translate-y-1/2 rounded-full border border-hairline-strong bg-surface" />
        </>
      );
    default:
      return null;
  }
}

export const Card: React.FC<CardProps> = ({
  children,
  className,
  variant = 'default',
  elevation = 1,
  hoverable = false,
  accent = 'none',
  as: Tag = 'div',
  ornament = 'none',
  signature = false,
  ...props
}) => (
  <Tag
    className={cn(
      'relative isolate rounded-[0.7rem] overflow-hidden',
      'transition-transform duration-200 ease-editorial',
      variants[variant],
      elevations[elevation],
      signature && 'ed-signature',
      accent !== 'none' &&
        'before:absolute before:left-0 before:inset-y-0 before:w-[3px] before:content-[""] before:z-10',
      accents[accent],
      // Lifts on hover; the shadow does not animate (transform only).
      hoverable && 'cursor-pointer hover:-translate-y-1 hover:border-hairline-strong',
      ornament === 'gamosa' && 'pt-[6px]',
      className
    )}
    {...(props as any)}
  >
    <Trim ornament={ornament} />
    {children}
  </Tag>
);

export const CardHeader: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  className,
  ...props
}) => <div className={cn('px-5 pt-5 pb-3', className)} {...props} />;

export const CardFooter: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  className,
  ...props
}) => (
  <div
    className={cn('px-5 py-4 border-t border-hairline flex items-center gap-3', className)}
    {...props}
  />
);

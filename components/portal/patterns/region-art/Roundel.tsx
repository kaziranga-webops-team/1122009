import type { ReactNode } from 'react';
import { cn } from '@/lib/core/utils';
import type { MedallionProps } from './types';

/** The round SVG frame every medallion is drawn in (100 viewBox). */
export function Roundel({ size = 96, className, style, spin, children }: MedallionProps & { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      width={size}
      height={size}
      className={cn('shrink-0', spin && 'ed-spin-slow', className)}
      style={style}
    >
      {children}
    </svg>
  );
}

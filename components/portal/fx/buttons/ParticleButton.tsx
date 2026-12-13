'use client';

/**
 * ParticleButton: marigold / gamosa-red petal burst (the "Register" CTA).
 *
 * After KokonutUI particle-button (MIT), without cva / radix: inline tone
 * map, plain <button>. Only transform / opacity animate.
 */

import { useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/core/utils';
import { haptic } from '../shared';
import { PaperBurst } from '@/components/portal/fx/ornament/PaperBurst';
import type { FxButtonTone } from '@/components/portal/fx/ornament/constants';
import { BASE, SIGNATURE_FILTER } from './constants';
import { boardStyle } from './utils';
import { Pinstripe } from './Pinstripe';

export interface ParticleButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: FxButtonTone;
  icon?: ReactNode;
  /** Petals instead of paper bits (default true). */
  petals?: boolean;
  /** The offset-print signature shadow — use on the ONE primary CTA of a screen. */
  signature?: boolean;
  size?: 'md' | 'lg';
}

export function ParticleButton({
  tone = 'red',
  icon,
  petals = true,
  signature = false,
  size = 'md',
  className,
  children,
  onClick,
  disabled,
  type = 'button',
  ...rest
}: ParticleButtonProps) {
  const [burst, setBurst] = useState(0);
  return (
    <span className="relative inline-flex" style={signature ? { filter: SIGNATURE_FILTER } : undefined}>
      <button
        type={type}
        disabled={disabled}
        className={cn(BASE, size === 'lg' && 'min-h-[52px] px-7 text-[0.9rem]', className)}
        style={boardStyle(tone, size === 'lg' ? 11 : 9)}
        onClick={(e) => {
          setBurst((b) => b + 1);
          haptic(10);
          onClick?.(e);
        }}
        {...rest}
      >
        <Pinstripe />
        {icon && <span className="relative shrink-0">{icon}</span>}
        <span className="relative">{children}</span>
      </button>
      <PaperBurst burstKey={burst || null} petals={petals} count={20} spread={78} />
    </span>
  );
}

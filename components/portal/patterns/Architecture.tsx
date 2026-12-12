import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/lib/core/utils';
import { toneColor, type Tone } from './palette';

/**
 * A jharokha: the cusped Mughal/Rajput window arch, with a little chhatri
 * dome on top and a bracketed balcony ledge below. For avatars, a featured
 * picture, the member pass. The arch is a CSS mask (`.ed-arch`, a stretched
 * SVG), so it scales to any width with no ids or hooks.
 *
 * The frame is drawn in nested arches: tone colour, a paper gap, then the
 * content. Give it a width (px/rem/%) or size it with className.
 */
export function JharokhaFrame({
  children,
  width,
  ratio = 4 / 5,
  tone = 'brass',
  finial = true,
  ledge = true,
  className,
  innerClassName,
  style,
}: {
  children?: ReactNode;
  width?: number | string;
  /** width / height of the window (default 4:5, portrait). */
  ratio?: number;
  tone?: Tone;
  finial?: boolean;
  ledge?: boolean;
  className?: string;
  /** Classes for the clipped content box (e.g. a background colour). */
  innerClassName?: string;
  style?: CSSProperties;
}) {
  const c = toneColor(tone);
  return (
    <div className={cn('relative inline-flex flex-col items-center', className)} style={{ width, ...style }}>
      {finial && (
        <svg aria-hidden="true" viewBox="0 0 40 20" className="-mb-[3%] w-[30%] shrink-0" style={{ fill: c }}>
          <path d="M5 20Q5 8 20 6Q35 8 35 20Z" />
          <path d="M19 6V1.5h2V6Z" />
          <circle cx="20" cy="1.6" r="1.6" />
          <path d="M2 20h36v-1.6H2Z" />
        </svg>
      )}
      <div className="ed-arch w-full p-[4%]" style={{ background: c, aspectRatio: ratio }}>
        <div className="ed-arch h-full w-full p-[3%]" style={{ background: 'rgb(var(--surface-raised))' }}>
          <div className={cn('ed-arch relative h-full w-full overflow-hidden bg-surface-sunken', innerClassName)}>{children}</div>
        </div>
      </div>
      {ledge && (
        <svg aria-hidden="true" viewBox="0 0 100 9" preserveAspectRatio="none" className="-mt-px h-[0.6rem] w-[112%] shrink-0" style={{ fill: c }}>
          <path d="M0 0h100v3.4H0Z" />
          <path d="M12 3.4Q15 9 18 3.4ZM30 3.4Q33 9 36 3.4ZM47 3.4Q50 9 53 3.4ZM64 3.4Q67 9 70 3.4ZM82 3.4Q85 9 88 3.4Z" />
        </svg>
      )}
    </div>
  );
}

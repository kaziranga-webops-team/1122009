'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/core/utils';
import { useReducedMotionFlag } from '@/components/portal/fx/shared';

/* ─── Pull-cord ends ─────────────────────────────────────────────────── */

/** A clay diya. `lit` shows a flickering flame and a warm glow. */
export function Diya({ lit, size = 30, className }: { lit: boolean; size?: number; className?: string }) {
  const reduce = useReducedMotionFlag();
  return (
    <svg aria-hidden="true" viewBox="0 0 40 34" width={size} height={(size * 34) / 40} className={cn('overflow-visible', className)}>
      {lit && (
        <circle cx="20" cy="9" r="13" fill="var(--kz-marigold, #f6b51e)" opacity="0.28" style={{ filter: 'blur(3px)' }} />
      )}
      <motion.path
        d="M20 2c3 4 4 7 4 9a4 4 0 0 1-8 0c0-2 1-5 4-9z"
        fill={lit ? 'var(--kz-marigold, #f6b51e)' : 'transparent'}
        stroke={lit ? 'var(--kz-red, #c8102e)' : 'transparent'}
        strokeWidth="0.8"
        style={{ originX: '50%', originY: '100%' }}
        animate={lit && !reduce ? { scaleY: [1, 1.12, 0.94, 1.06, 1], rotate: [0, -3, 2, -1, 0] } : { scaleY: 1, rotate: 0 }}
        transition={lit && !reduce ? { duration: 1.6, repeat: 3, ease: 'easeInOut' } : { duration: 0.2 }}
      />
      {lit && <path d="M20 7c1 2 1.6 3.4 1.6 4.4a1.6 1.6 0 0 1-3.2 0c0-1 .6-2.4 1.6-4.4z" fill="#fff6d6" />}
      <path d="M20 14v3" stroke="var(--kz-ink, #1c130c)" strokeWidth="1.2" strokeLinecap="round" />
      {/* the clay lamp */}
      <path d="M3 17h30c2 0 4-1 5-2c0 5-5 11-13 12h-10C8 26 3 22 3 17z" fill="var(--kz-brass, #9c5d14)" />
      <path d="M5 18h26" stroke="var(--kz-brass-light, #e3a936)" strokeWidth="1.2" />
      <path d="M9 22c3 1.5 6 2 11 2s8-.5 11-2" stroke="var(--kz-red, #c8102e)" strokeWidth="1" fill="none" strokeDasharray="1.5 2" />
      <path d="M14 27h12l-2 5h-8z" fill="var(--kz-brass, #9c5d14)" />
    </svg>
  );
}

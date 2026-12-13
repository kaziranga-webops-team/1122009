'use client';

/**
 * <AccountCard> — the Kaziranga House member pass (after KokonutUI
 * account-card + profile-dropdown, MIT).
 *
 * Front: forest-green pass with a mekhela border, jaali lattice, the member's
 * initials (or photo) set in a brass jharokha window, name in Yatra One, a
 * rubber role stamp, region / level / member-since in Akasha.
 * Back: the paper side — a seeded QR-style grid, email, programme and the
 * "if found" line, over a faint rangoli.
 *
 * Tilts towards the pointer and flips on click / Enter / Space. Reduced
 * motion: no tilt, the flip is instant. The pass carries the signature
 * offset-print shadow, so use it as THE featured item on a screen (profile
 * hero, avatar menu), not in lists.
 *
 * Pass `links` to render an account menu (profile-dropdown) under the pass.
 *
 * Load lazily where used (next/dynamic) — it's a featured, once-per-screen item.
 */

import { useState } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { RefreshCw } from '@/components/icons/animated/refresh-cw';
import { cn } from '@/lib/core/utils';
import { PRINT_SHADOW, SIGN, useReducedMotionFlag } from '@/components/portal/fx/shared';
import { AccountLinks } from './AccountLinks';
import { ROLE_STAMP } from './constants';
import { Face } from './Face';
import { PassBack } from './PassBack';
import type { AccountCardProps } from './types';
import { hash } from './utils';

export function AccountCard({
  user,
  flippable = true,
  tilt = true,
  links,
  footer,
  signature = true,
  className,
}: AccountCardProps) {
  const reduce = useReducedMotionFlag();
  const [flipped, setFlipped] = useState(false);
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const rx = useSpring(useTransform(py, [-0.5, 0.5], [7, -7]), { stiffness: 260, damping: 24 });
  const ry = useSpring(useTransform(px, [-0.5, 0.5], [-9, 9]), { stiffness: 260, damping: 24 });
  const canTilt = tilt && !reduce;

  const stamp = ROLE_STAMP[user.role] ?? ROLE_STAMP.USER;
  const memberNo = `KH-${(hash(user.uid ?? user.email ?? user.name) % 100000).toString().padStart(5, '0')}`;
  const region = user.role === 'RC' && user.rcRegion ? user.rcRegion : user.region;

  const flip = () => flippable && setFlipped((f) => !f);

  return (
    <div className={cn('w-full max-w-[22rem]', className)}>
      <motion.div
        className="relative"
        style={{ perspective: 1200 }}
        onPointerMove={(e) => {
          if (!canTilt || e.pointerType !== 'mouse') return;
          const r = e.currentTarget.getBoundingClientRect();
          px.set((e.clientX - r.left) / r.width - 0.5);
          py.set((e.clientY - r.top) / r.height - 0.5);
        }}
        onPointerLeave={() => {
          px.set(0);
          py.set(0);
        }}
      >
        <motion.div style={canTilt ? { rotateX: rx, rotateY: ry, transformStyle: 'preserve-3d' } : undefined}>
          <motion.div
            role={flippable ? 'button' : undefined}
            tabIndex={flippable ? 0 : undefined}
            aria-pressed={flippable ? flipped : undefined}
            aria-label={flippable ? `Member pass for ${user.name}. ${flipped ? 'Showing the back' : 'Showing the front'}; press to flip.` : `Member pass for ${user.name}`}
            onClick={flip}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                flip();
              }
            }}
            className={cn(
              'relative aspect-[1.58] w-full rounded-[10px] outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--brand))] focus-visible:ring-offset-4 focus-visible:ring-offset-[rgb(var(--surface))]',
              flippable && 'cursor-pointer'
            )}
            style={{ transformStyle: 'preserve-3d', boxShadow: signature ? PRINT_SHADOW : undefined }}
            animate={{ rotateY: flipped ? 180 : 0 }}
            transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 180, damping: 22 }}
          >
            {/* FRONT: one design per rank (see Face.tsx) */}
            <Face user={user} memberNo={memberNo} region={region} hidden={flipped} />

            {/* BACK */}
            <PassBack user={user} memberNo={memberNo} flipped={flipped} />
          </motion.div>
        </motion.div>
      </motion.div>

      {flippable && (
        <button
          type="button"
          onClick={flip}
          className={cn(SIGN, 'mx-auto mt-2 flex min-h-9 items-center gap-1.5 rounded-full px-3 text-[0.62rem] text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-[rgb(var(--brand))]')}
        >
          <RefreshCw size={13} animateOnHover aria-hidden /> Flip pass
        </button>
      )}

      {links && links.length > 0 && <AccountLinks links={links} />}
      {footer && <div className="mt-3">{footer}</div>}
    </div>
  );
}

export default AccountCard;

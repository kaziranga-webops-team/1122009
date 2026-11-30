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

import React, { useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { RefreshCw } from '@/components/icons/animated/refresh-cw';
import { cn } from '@/lib/utils';
import type { UserRole } from '@/types/portal';
import { BODY, DISPLAY, KZ, MONO, PRINT_SHADOW, RubberStamp, SIGN, useReducedMotionFlag } from './shared';
import { JaaliOverlay, JharokhaFrame, RangoliMedallion, WeaveBand } from './ornament';

export interface AccountCardUser {
  name: string;
  email?: string;
  role: UserRole;
  region?: string;
  rcRegion?: string;
  level?: string;
  programme?: string;
  /** ISO date: "member since". */
  createdAt?: string;
  avatarUrl?: string;
  uid?: string;
}

export interface AccountLink {
  label: ReactNode;
  href?: string;
  onClick?: () => void;
  icon?: ReactNode;
  danger?: boolean;
}

export interface AccountCardProps {
  user: AccountCardUser;
  flippable?: boolean;
  tilt?: boolean;
  /** Account-menu rows under the pass. */
  links?: AccountLink[];
  /** Anything else under the pass (e.g. a theme toggle row). */
  footer?: ReactNode;
  /** The offset-print signature shadow (default on). */
  signature?: boolean;
  className?: string;
}

export const ROLE_STAMP: Record<UserRole, { word: string; color: string }> = {
  USER: { word: 'Member', color: KZ.marigold },
  COMMUNITY_HEAD: { word: 'Community head', color: KZ.gold },
  RC: { word: 'Regional coordinator', color: '#ff8a7a' },
  ADMIN: { word: 'House admin', color: KZ.marigold },
  SUPER_ADMIN: { word: 'Super admin', color: KZ.rani },
};

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return ((parts[0][0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] ?? '' : '')).toUpperCase();
}

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function since(iso?: string) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString(undefined, { month: 'short', year: 'numeric' }).toUpperCase();
}

/** A 9x9 QR-ish grid with finder squares, seeded by the uid. */
function QrGrid({ seed }: { seed: string }) {
  const cells = useMemo(() => {
    let s = hash(seed) || 7;
    const out: boolean[] = [];
    for (let i = 0; i < 81; i++) {
      s = (s * 1103515245 + 12345) >>> 0;
      out.push(((s >> 8) & 3) === 0 || ((s >> 12) & 1) === 1);
    }
    return out;
  }, [seed]);
  const finder = (r: number, c: number) => (r < 3 && c < 3) || (r < 3 && c > 5) || (r > 5 && c < 3);
  return (
    <span aria-hidden="true" className="grid h-[72px] w-[72px] grid-cols-9 gap-[1px] bg-[var(--kz-cream,#f5e9cf)] p-1">
      {cells.map((on, i) => {
        const r = Math.floor(i / 9);
        const c = i % 9;
        const f = finder(r, c);
        const eye = f && r % 6 === 1 && c % 6 === 1;
        return (
          <span
            key={i}
            style={{ background: f || on ? 'var(--kz-ink,#1c130c)' : 'transparent', opacity: eye ? 0.55 : 1 }}
          />
        );
      })}
    </span>
  );
}

function Fact({ k, v }: { k: string; v: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className={cn(SIGN, 'text-[0.55rem] opacity-70')}>{k}</dt>
      <dd className={cn(SIGN, 'truncate text-[0.74rem]')}>{v}</dd>
    </div>
  );
}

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

  const face = 'absolute inset-0 overflow-hidden rounded-[10px]';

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
            {/* FRONT */}
            <div
              className={cn(face, 'text-[var(--kz-cream,#f5e9cf)]')}
              style={{ background: 'linear-gradient(150deg, var(--kz-green,#0f5e48), var(--kz-deep,#0a3b2f))', backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
              aria-hidden={flipped || undefined}
            >
              <JaaliOverlay className="text-[var(--kz-cream,#f5e9cf)]" opacity={0.09} size={48} />
              <WeaveBand kind="mekhela" thickness={12} />
              <div className="relative flex h-[calc(100%-12px-8px)] gap-3 p-3.5 pt-3">
                <JharokhaFrame size={68} className="mt-1">
                  {user.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={user.avatarUrl} alt="" className="h-full w-full object-cover" width={40} height={52} />
                  ) : (
                    <span className={cn(DISPLAY, 'text-[1.25rem] leading-none text-[var(--kz-ink,#1c130c)]')}>{initials(user.name)}</span>
                  )}
                </JharokhaFrame>
                <div className="flex min-w-0 flex-1 flex-col">
                  <p className={cn(SIGN, 'flex items-center justify-between gap-2 text-[0.55rem] opacity-80')}>
                    <span className="truncate">Kaziranga House · Member pass</span>
                    <span className="shrink-0 tabular-nums">{memberNo}</span>
                  </p>
                  <p className={cn(DISPLAY, 'mt-0.5 truncate text-[1.3rem] leading-tight')}>{user.name}</p>
                  <span className="mt-1">
                    <RubberStamp color={stamp.color} rotate={-4} className="px-2 py-0.5 text-[0.62rem]">
                      {stamp.word}
                    </RubberStamp>
                  </span>
                  <dl className="mt-auto grid grid-cols-3 gap-2">
                    <Fact k="Region" v={region || '—'} />
                    <Fact k="Level" v={user.level || '—'} />
                    <Fact k="Since" v={since(user.createdAt)} />
                  </dl>
                </div>
              </div>
              <WeaveBand kind="gamosa" thickness={8} className="absolute bottom-0 left-0" />
            </div>

            {/* BACK */}
            <div
              className={cn(face, 'text-[var(--kz-ink,#1c130c)]')}
              style={{
                background: '#fbf3df',
                transform: 'rotateY(180deg)',
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
              }}
              aria-hidden={!flipped || undefined}
            >
              <RangoliMedallion size={220} mono className="absolute -right-16 -top-12 text-[var(--kz-brass,#9c5d14)] opacity-15" />
              <WeaveBand kind="gamosa" thickness={10} />
              <div className="relative flex h-[calc(100%-10px)] gap-3 p-3.5">
                <div className="flex flex-col items-center gap-1">
                  <QrGrid seed={user.uid ?? user.email ?? user.name} />
                  <span className={cn(MONO, 'text-[0.6rem]')}>{memberNo}</span>
                </div>
                <div className="flex min-w-0 flex-1 flex-col">
                  <p className={cn(SIGN, 'text-[0.55rem] opacity-70')}>Holder</p>
                  <p className={cn(BODY, 'truncate text-[0.85rem] font-semibold')}>{user.email ?? user.name}</p>
                  {user.programme && (
                    <>
                      <p className={cn(SIGN, 'mt-1.5 text-[0.55rem] opacity-70')}>Programme</p>
                      <p className={cn(BODY, 'truncate text-[0.8rem]')}>{user.programme}</p>
                    </>
                  )}
                  <p className={cn(BODY, 'mt-auto text-[0.66rem] leading-snug opacity-70')}>
                    This pass belongs to the holder named on the front. If found, please return it to Kaziranga House.
                  </p>
                </div>
              </div>
            </div>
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

      {links && links.length > 0 && (
        <ul className="mt-3 overflow-hidden rounded-[8px] border border-hairline bg-surface-raised" role="list">
          {links.map((l, i) => {
            const cls = cn(
              BODY,
              'flex min-h-11 w-full items-center gap-3 px-3.5 text-left text-[0.9rem] transition-colors hover:bg-surface-sunken focus-visible:bg-surface-sunken focus-visible:outline-none',
              l.danger ? 'text-[var(--kz-red,#c8102e)] dark:text-[#ff7a85]' : 'text-ink'
            );
            const inner = (
              <>
                {l.icon && <span className="grid w-5 shrink-0 place-items-center opacity-80">{l.icon}</span>}
                <span className="truncate">{l.label}</span>
              </>
            );
            return (
              <li key={i} className={cn(i > 0 && 'border-t border-dotted border-hairline')}>
                {l.href ? (
                  <Link href={l.href} onClick={l.onClick} className={cls}>
                    {inner}
                  </Link>
                ) : (
                  <button type="button" onClick={l.onClick} className={cls}>
                    {inner}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {footer && <div className="mt-3">{footer}</div>}
    </div>
  );
}

export default AccountCard;

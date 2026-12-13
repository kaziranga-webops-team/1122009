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
import { cn } from '@/lib/core/utils';
import type { UserRole } from '@/types/portal';
import { Users } from 'lucide-react';
import { communityBySlug } from '@/lib/communities/communities';
import { toRegion } from '@/lib/portal/regions';
import { REGION_THEMES, regionImage } from '@/components/portal/home/RegionArt';
import CommunityPatch from '@/components/communities/CommunityPatch';
import CommunityMotif from '@/components/communities/CommunityMotif';
import { BODY, DISPLAY, KZ, MONO, PRINT_SHADOW, RubberStamp, SIGN, useReducedMotionFlag } from './shared';
import { JaaliOverlay } from '@/components/portal/fx/ornament/JaaliOverlay';
import { RangoliMedallion } from '@/components/portal/fx/ornament/RangoliMedallion';
import { WeaveBand } from '@/components/portal/fx/ornament/WeaveBand';

export interface AccountCardUser {
  name: string;
  email?: string;
  role: UserRole;
  region?: string;
  rcRegion?: string;
  level?: string;
  programme?: string;
  /** Academic term from the allocation sheet, e.g. "26DS". */
  term?: string;
  /** ISO date: "member since". */
  createdAt?: string;
  avatarUrl?: string;
  uid?: string;
  /** Council title from the council list, e.g. "House Secretary". */
  councilTitle?: string;
  /** Council year, e.g. "2026-27". */
  tenure?: string;
  /** Communities they run (slugs), for a community head. */
  communitySlugs?: string[];
  /** Leadership seat: house leadership in the council list, or an admin. */
  leadership?: boolean;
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


/* ─── The faces: more detail as the rank goes up ─────────────────── */

type Rank = 'member' | 'head' | 'rc' | 'leader';

export function rankOf(u: AccountCardUser): Rank {
  if (u.leadership || u.role === 'ADMIN' || u.role === 'SUPER_ADMIN') return 'leader';
  if (u.role === 'RC') return 'rc';
  if (u.role === 'COMMUNITY_HEAD') return 'head';
  return 'member';
}

/** The holder's photo, always a plain circle. */
function Portrait({ user, ring, size = 68 }: { user: AccountCardUser; ring: string; size?: number }) {
  return (
    <span
      className="grid shrink-0 place-items-center overflow-hidden rounded-full bg-[var(--kz-cream,#f5e9cf)]"
      style={{ width: size, height: size, boxShadow: `0 0 0 2px ${ring}, 0 8px 18px -8px rgba(0,0,0,0.6)` }}
    >
      {user.avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={user.avatarUrl} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" width={size} height={size} />
      ) : (
        <span className={cn(DISPLAY, 'text-[1.4rem] leading-none text-[var(--kz-ink,#1c130c)]')}>{initials(user.name)}</span>
      )}
    </span>
  );
}

/** Fine engraved rings, like the guilloche on a banknote. */
function Guilloche({ color }: { color: string }) {
  return (
    <svg aria-hidden viewBox="0 0 200 200" className="pointer-events-none absolute -right-16 -top-20 h-[150%] opacity-[0.22]">
      {Array.from({ length: 18 }, (_, i) => (
        <ellipse key={i} cx="100" cy="100" rx={30 + i * 4} ry={18 + i * 4.6} fill="none" stroke={color} strokeWidth="0.45" transform={`rotate(${i * 10} 100 100)`} />
      ))}
    </svg>
  );
}

const GOLD = 'linear-gradient(100deg,#b8862b 0%,#f7dc8a 35%,#c9952f 55%,#f3d27a 75%,#a8781f 100%)';

function Face({ user, memberNo, region, hidden }: { user: AccountCardUser; memberNo: string; region?: string; hidden: boolean }) {
  const rank = rankOf(user);
  // A head with no community set yet still gets a head's card, in the house rani.
  const community =
    user.communitySlugs?.map((s) => communityBySlug(s)).find(Boolean) ??
    (rank === 'head' ? { slug: '', name: 'a community', focus: '', line: '', group: 'ideas' as const, Icon: Users, bg: '#e2387a', ink: '#fffaf0' } : undefined);
  const theRegion = toRegion(region);
  const regionKey = theRegion && theRegion !== 'Other' ? theRegion : null;
  const title =
    user.councilTitle ||
    (rank === 'head' && community ? `Head of ${community.name}` : rank === 'rc' && theRegion ? `Regional coordinator, ${theRegion}` : ROLE_STAMP[user.role]?.word ?? 'Member');

  const base = 'absolute inset-0 overflow-hidden rounded-[10px]';
  const hide = { backfaceVisibility: 'hidden' as const, WebkitBackfaceVisibility: 'hidden' as const };

  // what each rank shows: more as the rank goes up
  const facts: [string, string][] =
    rank === 'leader'
      ? [['Tenure', user.tenure ? user.tenure.replace('-', '–') : '—'], ['Region', theRegion || '—'], ['Level', user.level || '—']]
      : rank === 'rc'
        ? [['Region', theRegion || '—'], ['Tenure', user.tenure ? user.tenure.replace('-', '–') : '—'], ['Level', user.level || '—']]
        : rank === 'head'
          ? [['Runs', String(user.communitySlugs?.length || 1)], ['Region', theRegion || '—'], ['Level', user.level || '—']]
          : [['Region', theRegion || '—'], ['Level', user.level || '—'], ['Since', since(user.createdAt)]];

  if (rank === 'leader') {
    return (
      <div className={cn(base, 'text-[#f3e3b5]')} style={{ background: 'radial-gradient(120% 140% at 0% 0%, #2a2116 0%, #120d08 55%, #0b0805 100%)', ...hide }} aria-hidden={hidden || undefined}>
        <Guilloche color="#e9c56a" />
        {/* a hairline gold frame inset from the edge */}
        <span aria-hidden className="absolute inset-[7px] rounded-[6px] border border-[#d9b25a]/45" />
        <div className="relative flex h-full flex-col p-4">
          <div className="flex items-start justify-between gap-3">
            <p className={cn(DISPLAY, 'min-w-0 truncate whitespace-nowrap bg-clip-text text-[1.05rem] leading-tight text-transparent')} style={{ backgroundImage: GOLD }}>
              Kaziranga House
            </p>
            <span className={cn(MONO, 'shrink-0 whitespace-nowrap text-[0.6rem] tracking-[0.12em] text-[#d9b25a]/80')}>{memberNo}</span>
          </div>
          <div className="mt-auto flex items-end gap-3">
            <Portrait user={user} ring="#d9b25a" size={64} />
            <div className="min-w-0 flex-1">
              <p className={cn(DISPLAY, 'truncate bg-clip-text text-[1.35rem] leading-tight text-transparent')} style={{ backgroundImage: GOLD }}>
                {user.name}
              </p>
              <p className={cn(BODY, 'truncate text-[0.78rem] font-semibold text-[#f3e3b5]/90')}>{title}</p>
            </div>
          </div>
          <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-[#d9b25a]/30 pt-2">
            {facts.map(([k, v]) => (
              <Fact key={k} k={k} v={v} />
            ))}
          </dl>
        </div>
      </div>
    );
  }

  if (rank === 'rc') {
    const rk = regionKey ?? 'Chennai';
    return (
      <div className={cn(base, 'text-[#fffaf0]')} style={{ background: REGION_THEMES[rk].sky, ...hide }} aria-hidden={hidden || undefined}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={regionImage(rk, 640)} alt="" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: REGION_THEMES[rk].focus }} />
        <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#0b0805]/90 via-[#0b0805]/45 to-[#0b0805]/10" />
        <div className="relative flex h-full flex-col p-4">
          <div className="flex items-start justify-between gap-3">
            <span className={cn(BODY, 'rounded-full bg-[#fffaf0]/90 px-2.5 py-1 text-[0.68rem] font-bold text-[#1c130c]')}>{theRegion || 'Region'}</span>
            <span className={cn(MONO, 'shrink-0 whitespace-nowrap text-[0.6rem] tracking-[0.12em] opacity-80')}>{memberNo}</span>
          </div>
          <div className="mt-auto flex items-end gap-3">
            <Portrait user={user} ring="#fffaf0" size={60} />
            <div className="min-w-0 flex-1">
              <p className={cn(DISPLAY, 'truncate text-[1.3rem] leading-tight')}>{user.name}</p>
              <p className={cn(BODY, 'truncate text-[0.78rem] font-semibold opacity-90')}>{title}</p>
            </div>
          </div>
          <dl className="mt-2.5 grid grid-cols-3 gap-2 border-t border-[#fffaf0]/25 pt-2">
            {facts.map(([k, v]) => (
              <Fact key={k} k={k} v={v} />
            ))}
          </dl>
        </div>
      </div>
    );
  }

  if (rank === 'head' && community) {
    return (
      <div className={cn(base, 'kz-halftone')} style={{ background: community.bg, color: community.ink, ['--dot' as string]: 'rgba(0,0,0,0.13)', ...hide }} aria-hidden={hidden || undefined}>
        {/* the community's own drawing (code, circuits, chessboard…), with its badge cropped large */}
        <CommunityMotif slug={community.slug} className="opacity-[0.16]" />
        <span aria-hidden className="absolute -bottom-10 -right-10 opacity-20">
          <community.Icon style={{ width: 170, height: 170 }} strokeWidth={1.2} />
        </span>
        <span aria-hidden className="absolute inset-[7px] rounded-[6px] border-[1.5px] border-dashed border-current opacity-35" />
        <div className="relative flex h-full flex-col p-4">
          <div className="flex items-start justify-between gap-3">
            {community.slug ? <CommunityPatch c={community} size={34} /> : <span className={cn(DISPLAY, 'text-[1rem] leading-none')}>Kaziranga House</span>}
            <span className={cn(MONO, 'shrink-0 whitespace-nowrap text-[0.6rem] tracking-[0.12em] opacity-80')}>{memberNo}</span>
          </div>
          <div className="mt-auto flex items-end gap-3">
            <Portrait user={user} ring={community.ink} size={60} />
            <div className="min-w-0 flex-1">
              <p className={cn(DISPLAY, 'truncate text-[1.3rem] leading-tight')}>{user.name}</p>
              <p className={cn(BODY, 'truncate text-[0.78rem] font-semibold opacity-90')}>{title}</p>
            </div>
          </div>
          <dl className="mt-2.5 grid grid-cols-3 gap-2 border-t border-current/25 pt-2" style={{ borderColor: 'color-mix(in srgb, currentColor 25%, transparent)' }}>
            {facts.map(([k, v]) => (
              <Fact key={k} k={k} v={v} />
            ))}
          </dl>
        </div>
      </div>
    );
  }

  // Member: the gamosa pass. Ivory handloom with the red woven hems of the
  // gamosa, the cloth Assam welcomes every guest with: the house welcoming you.
  return (
    <div
      className={cn(base, 'text-[var(--kz-ink,#1c130c)]')}
      style={{
        background:
          'repeating-linear-gradient(0deg, rgba(120,80,30,0.035) 0 1px, transparent 1px 3px), repeating-linear-gradient(90deg, rgba(120,80,30,0.03) 0 1px, transparent 1px 3px), #fbf4e4',
        ...hide,
      }}
      aria-hidden={hidden || undefined}
    >
      <WeaveBand kind="gamosa" thickness={14} />
      <WeaveBand kind="gamosa" thickness={14} className="absolute bottom-0 left-0" />
      {/* a woven red motif, large and faint, in the corner */}
      <RangoliMedallion size={190} mono className="absolute -right-14 top-1/2 -translate-y-1/2 text-[#c8102e] opacity-[0.09]" />
      <div className="relative flex h-[calc(100%-28px)] flex-col px-4 py-3">
        <div className="flex items-start justify-between gap-3">
          <p className={cn(DISPLAY, 'min-w-0 truncate whitespace-nowrap text-[1rem] leading-tight text-[#c8102e]')}>Kaziranga House</p>
          <span className={cn(MONO, 'shrink-0 whitespace-nowrap text-[0.6rem] tracking-[0.12em] text-[#7a5a3a]')}>{memberNo}</span>
        </div>
        <div className="mt-auto flex items-end gap-3">
          <Portrait user={user} ring="#c8102e" size={60} />
          <div className="min-w-0 flex-1">
            <p className={cn(DISPLAY, 'truncate text-[1.3rem] leading-tight')}>{user.name}</p>
            <p className={cn(BODY, 'truncate text-[0.78rem] font-semibold text-[#c8102e]')}>{title}</p>
          </div>
        </div>
        <dl className="mt-2 grid grid-cols-3 gap-2 border-t border-dashed border-[#c8102e]/35 pt-1.5">
          {facts.map(([k, v]) => (
            <Fact key={k} k={k} v={v} />
          ))}
        </dl>
      </div>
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
            {/* FRONT: one design per rank (see Face below) */}
            <Face user={user} memberNo={memberNo} region={region} hidden={flipped} />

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
                  {(user.programme || user.term) && (
                    <div className="mt-1.5 flex items-baseline gap-3">
                      {user.programme && (
                        <div className="min-w-0 flex-1">
                          <p className={cn(SIGN, 'text-[0.55rem] opacity-70')}>Programme</p>
                          <p className={cn(BODY, 'truncate text-[0.8rem]')}>{user.programme}</p>
                        </div>
                      )}
                      {user.term && (
                        <div className="shrink-0">
                          <p className={cn(SIGN, 'text-[0.55rem] opacity-70')}>Term</p>
                          <p className={cn(BODY, 'text-[0.8rem]')}>{user.term}</p>
                        </div>
                      )}
                    </div>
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

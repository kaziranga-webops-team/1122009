'use client';

/**
 * <ScrollIndex> — a section rail for long pages (after KokonutUI scroll-index,
 * MIT). A dotted kolam thread down the right edge with one bead per section;
 * the current section's bead blooms into a marigold. Hover / focus the rail to
 * read every label; click a bead to jump. On phones (below lg) it becomes a
 * thin gamosa-red reading thread across the top of the page instead.
 *
 * Sections are found by id: give each section element `id` and
 * `scroll-margin-top` (or pass `offset`).
 */

import React, { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue } from 'framer-motion';
import { cn } from '@/lib/core/utils';
import { SIGN, prefersReducedMotion } from './shared';

export interface ScrollIndexSection {
  id: string;
  label: string;
}

export interface ScrollIndexProps {
  sections: ScrollIndexSection[];
  /** Space under the fixed top bar, in px. */
  offset?: number;
  /** Show the phone reading thread (default true). */
  mobileThread?: boolean;
  label?: string;
  className?: string;
}

function Marigold({ active }: { active: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className="h-5 w-5 transition-transform duration-200"
      style={{ transform: active ? 'scale(1)' : 'scale(0.42)' }}
    >
      {active ? (
        <>
          {Array.from({ length: 8 }, (_, i) => (
            <ellipse
              key={i}
              cx="10"
              cy="4.6"
              rx="2.6"
              ry="4"
              fill="var(--kz-marigold,#f6b51e)"
              stroke="var(--kz-brass,#9c5d14)"
              strokeWidth="0.5"
              transform={`rotate(${i * 45} 10 10)`}
            />
          ))}
          <circle cx="10" cy="10" r="3" fill="var(--kz-red,#c8102e)" />
        </>
      ) : (
        <circle cx="10" cy="10" r="5" fill="currentColor" />
      )}
    </svg>
  );
}

export function ScrollIndex({ sections, offset = 96, mobileThread = true, label = 'On this page', className }: ScrollIndexProps) {
  const [active, setActive] = useState(sections[0]?.id);
  const progress = useMotionValue(0);
  const frame = useRef<number | null>(null);

  useEffect(() => {
    const measure = () => {
      frame.current = null;
      let current = sections[0]?.id;
      for (const s of sections) {
        const el = document.getElementById(s.id);
        if (el && el.getBoundingClientRect().top - offset <= 8) current = s.id;
      }
      const max = document.documentElement.scrollHeight - window.innerHeight;
      // at the very bottom, the last section is current even if it is short
      if (max > 0 && window.scrollY >= max - 2) current = sections[sections.length - 1]?.id;
      setActive(current);
      progress.set(max > 0 ? Math.min(window.scrollY / max, 1) : 0);
    };
    const onScroll = () => {
      if (frame.current == null) frame.current = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame.current != null) cancelAnimationFrame(frame.current);
    };
  }, [sections, offset, progress]);

  const jump = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    setActive(id);
  };

  if (sections.length === 0) return null;

  return (
    <>
      {mobileThread && (
        <motion.span
          aria-hidden="true"
          className="fixed inset-x-0 z-40 h-[3px] origin-left lg:hidden"
          style={{ top: 'var(--navbar-height, 0px)', scaleX: progress, background: 'var(--kz-red,#c8102e)' }}
        />
      )}
      <nav
        aria-label={label}
        className={cn('group fixed right-4 top-1/2 z-30 hidden -translate-y-1/2 lg:block', className)}
      >
        {/* the kolam thread */}
        <span
          aria-hidden="true"
          className="absolute bottom-3 right-[9px] top-3 w-[2px] text-ink-faint"
          style={{ backgroundImage: 'radial-gradient(currentColor 1px, transparent 1.3px)', backgroundSize: '2px 6px' }}
        />
        <ol className="relative flex flex-col gap-1.5">
          {sections.map((s) => {
            const on = s.id === active;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => jump(s.id)}
                  aria-current={on ? 'location' : undefined}
                  className="flex min-h-8 w-full items-center justify-end gap-2 rounded-full pl-2 text-ink-faint outline-none focus-visible:ring-2 focus-visible:ring-[rgb(var(--brand))]"
                >
                  <span
                    className={cn(
                      SIGN,
                      'whitespace-nowrap rounded-[3px] bg-surface-raised px-1.5 py-0.5 text-[0.62rem] transition-[opacity,transform] duration-200',
                      on ? 'text-ink opacity-100' : 'translate-x-1 opacity-0 group-hover:translate-x-0 group-hover:opacity-100 group-focus-within:translate-x-0 group-focus-within:opacity-100'
                    )}
                  >
                    {s.label}
                  </span>
                  <Marigold active={on} />
                </button>
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}

export default ScrollIndex;

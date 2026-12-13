'use client';

import React, { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/core/utils';

export interface JumpPart {
  /** The element id of the part, e.g. "ef-about". */
  id: string;
  label: string;
}

/**
 * The parts of a long form as a tab strip that sticks under the top bar.
 * Tapping one scrolls there; the part you are reading is underlined (it
 * follows your scroll), so the strip also says where you are. It spans the
 * card edge to edge on one hairline, lined up with the content; on phones it
 * scrolls sideways inside itself, with a fade that says there is more, and
 * keeps the current part in view. On a laptop every part fits.
 *
 * Expects to sit first inside a card padded p-5 / sm:p-6.
 */
export const FormJumpBar: React.FC<{ parts: JumpPart[] }> = ({ parts }) => {
  const [active, setActive] = useState(parts[0]?.id);
  const listRef = useRef<HTMLUListElement>(null);

  // The part nearest the top of the screen (under the top bar and this strip) is current.
  useEffect(() => {
    const els = parts.map((p) => document.getElementById(p.id)).filter(Boolean) as HTMLElement[];
    if (!els.length) return;
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: '-120px 0px -55% 0px', threshold: 0 }
    );
    els.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, [parts]);

  // Keep the current tab in view when the strip scrolls sideways (the strip only, never the page).
  useEffect(() => {
    const list = listRef.current;
    const el = list?.querySelector<HTMLElement>(`[data-part="${active}"]`);
    if (!list || !el) return;
    const left = el.offsetLeft - list.clientWidth / 2 + el.clientWidth / 2;
    list.scrollTo({ left, behavior: 'smooth' });
  }, [active]);

  return (
    <nav
      aria-label="Parts of the form"
      className="sticky top-14 z-20 -mx-5 -mt-5 border-b border-hairline bg-surface-raised sm:-mx-6 sm:-mt-6 rounded-t-[inherit]"
    >
      <ul
        ref={listRef}
        className="no-scrollbar flex overflow-x-auto px-3 [mask-image:linear-gradient(to_right,#000_calc(100%-2rem),transparent)] sm:px-4 md:[mask-image:none]"
      >
        {parts.map((p) => {
          const on = p.id === active;
          return (
            <li key={p.id} className="shrink-0" data-part={p.id}>
              <a
                href={`#${p.id}`}
                onClick={() => setActive(p.id)}
                aria-current={on ? 'location' : undefined}
                className={cn(
                  'relative flex h-12 items-center px-2.5 text-[0.875rem] font-semibold transition-colors',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand',
                  on ? 'text-ink' : 'text-ink-muted hover:text-ink'
                )}
              >
                {p.label}
                <span
                  aria-hidden
                  className={cn('absolute inset-x-2.5 -bottom-px h-0.5 rounded-full transition-opacity', on ? 'bg-brand opacity-100' : 'opacity-0')}
                />
              </a>
            </li>
          );
        })}
        {/* Room after the last tab, so the fade never covers it. */}
        <li aria-hidden className="w-6 shrink-0 md:hidden" />
      </ul>
    </nav>
  );
};

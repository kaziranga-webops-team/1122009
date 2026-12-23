'use client';

import { useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/core/utils';
import { CATEGORIES, type Category } from '@/lib/portal/forYou';

type Choice = Category | 'All';

// Events in no main category ("Other") show under All only: four choices fit
// beside the title even on a phone.
const CHOICES: Choice[] = ['All', ...CATEGORIES.filter((c) => c !== 'Other')];

/**
 * The events page's category, as one switch beside the title in the main
 * website's signwriter capitals: a pale jute track with an ink block that
 * slides to the chosen category. Arrow keys
 * move along it; on a phone it scrolls sideways if it has to.
 */
export function CategorySwitch({ value, onChange }: { value: Choice; onChange: (c: Choice) => void }) {
  const reduce = useReducedMotion();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const move = (to: number) => {
    const i = (to + CHOICES.length) % CHOICES.length;
    onChange(CHOICES[i]);
    refs.current[i]?.focus();
    refs.current[i]?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  };

  return (
    <div className="min-w-0 overflow-x-auto no-scrollbar">
      <div
        role="radiogroup"
        aria-label="Category"
        className="inline-flex items-center gap-0.5 rounded-[12px] bg-surface-sunken p-1"
        onKeyDown={(e) => {
          const at = CHOICES.indexOf(value);
          if (e.key === 'ArrowRight' || e.key === 'ArrowDown') (e.preventDefault(), move(at + 1));
          else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') (e.preventDefault(), move(at - 1));
          else if (e.key === 'Home') (e.preventDefault(), move(0));
          else if (e.key === 'End') (e.preventDefault(), move(CHOICES.length - 1));
        }}
      >
        {CHOICES.map((c, i) => {
          const on = c === value;
          return (
            <button
              key={c}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={on}
              tabIndex={on ? 0 : -1}
              onClick={() => onChange(c)}
              className={cn(
                'kz-sign relative h-8 shrink-0 whitespace-nowrap rounded-[8px] px-2 pt-[0.12em] text-[0.66rem] uppercase tracking-[0.06em] transition-colors sm:h-9 sm:px-4 sm:text-[0.76rem]',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
                on ? 'text-ink-invert' : 'text-ink-muted hover:text-ink'
              )}
            >
              {on && (
                <motion.span
                  layoutId="events-category-pill"
                  transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 520, damping: 40 }}
                  className="absolute inset-0 rounded-[8px] bg-ink"
                  aria-hidden
                />
              )}
              <span className="relative">{c}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

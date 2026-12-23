'use client';

import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/core/utils';

export interface DropdownOption<T extends string> {
  id: T;
  label: string;
  /** How many items this choice would show, if known. */
  count?: number;
}

/**
 * A filter as a pill that opens a short list: the pill says the filter's
 * name and, once something other than the first option is chosen, the
 * choice (and turns the house green). The list opens under the pill, on
 * the side with room, and closes on a choice, a click elsewhere or Escape.
 * Arrow keys move through it.
 */
export function FilterDropdown<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: DropdownOption<T>[];
  onChange: (v: T) => void;
}) {
  const [open, setOpen] = useState(false);
  const [alignRight, setAlignRight] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const reduce = useReducedMotion();
  const id = useId();
  const current = options.find((o) => o.id === value) ?? options[0];
  const active = value !== options[0].id;

  // Open towards the side with room: a 15rem list never runs off a phone's edge.
  useLayoutEffect(() => {
    if (!open || !box.current) return;
    const r = box.current.getBoundingClientRect();
    setAlignRight(r.left + 240 > window.innerWidth - 12);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    // Focus the chosen option, so the arrows start from it.
    list.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]')?.focus();
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const move = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const items = [...(list.current?.querySelectorAll<HTMLButtonElement>('button') ?? [])];
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
  };

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={id}
        className={cn(
          'inline-flex h-10 items-center gap-1.5 rounded-[10px] border px-4 text-[0.875rem] font-semibold transition-colors',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand',
          active ? 'border-brand/50 bg-brand/10 text-brand' : 'border-hairline bg-surface-raised text-ink hover:border-hairline-strong'
        )}
      >
        {active ? current.label : label}
        <ChevronDown className={cn('h-4 w-4 transition-transform duration-200', open && 'rotate-180')} aria-hidden />
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            ref={list}
            id={id}
            role="listbox"
            aria-label={label}
            onKeyDown={move}
            initial={reduce ? false : { opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={{ duration: 0.14 }}
            className={cn(
              'absolute top-full z-40 mt-2 max-h-[min(22rem,60vh)] w-60 overflow-y-auto rounded-2xl border border-hairline bg-surface-overlay p-1.5 shadow-e-3',
              alignRight ? 'right-0' : 'left-0'
            )}
            data-lenis-prevent
          >
            {options.map((o) => {
              const on = o.id === value;
              return (
                <li key={o.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={on}
                    onClick={() => {
                      onChange(o.id);
                      setOpen(false);
                    }}
                    className={cn(
                      'flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[0.9rem] transition-colors focus-visible:outline-none',
                      on ? 'bg-brand/10 font-semibold text-ink' : 'text-ink hover:bg-surface-sunken focus-visible:bg-surface-sunken'
                    )}
                  >
                    <span className="w-4 shrink-0">{on && <Check className="h-4 w-4 text-brand" aria-hidden />}</span>
                    <span className="min-w-0 flex-1 truncate">{o.label}</span>
                    {o.count !== undefined && <span className="nums shrink-0 text-[0.8rem] text-ink-faint">{o.count}</span>}
                  </button>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

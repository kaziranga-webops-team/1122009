'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, Star } from 'lucide-react';
import type { AnswerValue, FormField } from '@/lib/forms/types';
import { cn } from '@/lib/core/utils';

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/** The choice, star and scale buttons: big targets, a key hint, a clear picked state. Radii 12px. */
const OPTION =
  'group flex min-h-12 w-full items-center gap-3 rounded-[12px] border px-3 py-2.5 text-left text-[1rem] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand';
/** All-at-once: quiet boxes, the circle or tick carries the state. */
const PAGE_OPTION = (on: boolean) => (on ? 'border-brand bg-brand/10 text-ink' : 'border-hairline bg-surface-overlay text-ink hover:border-hairline-strong');
const optionState = (on: boolean) =>
  on ? 'border-brand bg-brand/10 text-ink' : 'border-hairline-strong bg-surface-raised text-ink hover:border-brand/50 hover:bg-brand/5';

/** All-at-once forms: the radio circle or checkbox people know from every other form. */
function Mark({ on, square }: { on: boolean; square: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        'grid h-5 w-5 shrink-0 place-items-center border-2 transition-colors',
        square ? 'rounded-[6px]' : 'rounded-full',
        on ? 'border-brand bg-brand' : 'border-ink-faint bg-surface-raised group-hover:border-brand/60'
      )}
    >
      {on && (square ? <Check className="h-3.5 w-3.5 text-brand-contrast" strokeWidth={3} /> : <span className="h-2 w-2 rounded-full bg-brand-contrast" />)}
    </span>
  );
}

function KeyHint({ k, on }: { k: string; on: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        'grid h-7 min-w-7 shrink-0 place-items-center rounded-[6px] border px-1 text-[0.75rem] font-bold',
        on ? 'border-brand bg-brand text-brand-contrast' : 'border-hairline-strong text-ink-muted'
      )}
    >
      {k}
    </span>
  );
}

const TEXT_INPUT =
  'w-full border-0 border-b-2 border-hairline-strong bg-transparent px-0 py-2 text-[1.25rem] text-ink placeholder:text-ink-faint focus:border-brand focus:outline-none focus:ring-0 sm:text-[1.5rem]';

/**
 * One question's answer area. `active` means it is the question on screen in
 * one-at-a-time mode: then it takes focus and listens for its shortcuts.
 * `onAdvance` is called when a single-tap answer is picked, so the form can
 * move on by itself (choice, yes/no, stars, scale), as people expect.
 */
export const FieldInput: React.FC<{
  field: FormField;
  value: AnswerValue | undefined;
  onChange: (v: AnswerValue) => void;
  onAdvance?: () => void;
  active?: boolean;
  invalid?: boolean;
  /** steps: big lettered options with key shortcuts; page: radio circles and checkboxes, calmer text size. */
  mode?: 'steps' | 'page';
}> = ({ field, value, onChange, onAdvance, active = false, invalid = false, mode = 'steps' }) => {
  const page = mode === 'page';
  const textInput = page ? 'ed-field text-[1rem]' : TEXT_INPUT;
  const inputRef = useRef<HTMLInputElement & HTMLTextAreaElement & HTMLSelectElement>(null);
  const [other, setOther] = useState(() => {
    if (!field.allowOther) return '';
    const known = new Set(field.options ?? []);
    if (Array.isArray(value)) return value.find((v) => !known.has(v)) ?? '';
    return typeof value === 'string' && value && !known.has(value) ? value : '';
  });

  useEffect(() => {
    if (active) inputRef.current?.focus({ preventScroll: true });
  }, [active]);

  const options = field.options ?? [];
  const picked = Array.isArray(value) ? value : typeof value === 'string' && value ? [value] : [];

  const pick = (opt: string) => {
    if (field.type === 'multi') {
      const next = picked.includes(opt) ? picked.filter((p) => p !== opt) : [...picked, opt];
      onChange(next);
    } else {
      onChange(opt);
      window.setTimeout(() => onAdvance?.(), 260);
    }
  };

  // Shortcuts for the question on screen: letters pick options, Y/N, digits for stars and scales.
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement;
      if (t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && (t as HTMLInputElement).type !== 'radio' && (t as HTMLInputElement).type !== 'checkbox')) return;
      const k = e.key.toUpperCase();
      if ((field.type === 'choice' || field.type === 'multi') && LETTERS.includes(k)) {
        const opt = options[LETTERS.indexOf(k)];
        if (opt) {
          e.preventDefault();
          pick(opt);
        }
      } else if (field.type === 'yesno' && (k === 'Y' || k === 'N')) {
        e.preventDefault();
        onChange(k === 'Y');
        window.setTimeout(() => onAdvance?.(), 260);
      } else if (field.type === 'rating' && /^[1-5]$/.test(k)) {
        e.preventDefault();
        onChange(Number(k));
        window.setTimeout(() => onAdvance?.(), 260);
      } else if (field.type === 'scale' && /^\d$/.test(k)) {
        const n = Number(k);
        if (n >= (field.min ?? 0) && n <= (field.max ?? 10)) {
          e.preventDefault();
          onChange(n);
          window.setTimeout(() => onAdvance?.(), 260);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const describedBy = invalid ? `${field.id}-problem` : undefined;

  switch (field.type) {
    case 'statement':
    case 'section':
      return null;

    case 'consent': {
      const on = value === true;
      return (
        <button
          type="button"
          role="checkbox"
          aria-checked={on}
          aria-describedby={describedBy}
          onClick={() => onChange(!on)}
          className={cn('group flex w-full items-start gap-3 rounded-[12px] border px-3 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand', on ? 'border-brand bg-brand/10' : invalid ? 'border-accent/60 bg-surface-overlay' : 'border-hairline-strong bg-surface-overlay hover:border-ink/40')}
        >
          <span className="mt-0.5"><Mark on={on} square /></span>
          <span className="text-[1rem] leading-snug text-ink">
            {page ? field.label : 'I agree'}
            {page && field.required && <span className="text-accent"> *</span>}
          </span>
        </button>
      );
    }

    case 'long':
      return (
        <div>
          <textarea
            ref={inputRef}
            id={field.id}
            rows={page ? 3 : 4}
            value={typeof value === 'string' ? value : ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder={field.placeholder || 'Type your answer here…'}
            maxLength={field.maxLength}
            aria-labelledby={`${field.id}-label`}
            aria-invalid={invalid}
            aria-describedby={describedBy}
            className={cn(textInput, 'resize-none', !page && 'text-[1.125rem] sm:text-[1.25rem]')}
          />
          <p className={cn('mt-2 flex justify-between text-[0.8125rem] text-ink-faint', page && !field.maxLength && 'hidden')}>
            {!page && <span className="hidden sm:inline">Shift + Enter for a new line</span>}
            {field.maxLength ? <span className="nums">{(typeof value === 'string' ? value.length : 0)}/{field.maxLength}</span> : null}
          </p>
        </div>
      );

    case 'choice':
    case 'multi':
      return (
        <div role={field.type === 'multi' ? 'group' : 'radiogroup'} aria-labelledby={`${field.id}-label`} aria-describedby={describedBy} className={cn('grid gap-2', page ? [options.length > 1 && options.every((o) => o.length <= 26) && 'sm:grid-cols-2', options.length === 2 && !field.allowOther && options.every((o) => o.length <= 11) && 'grid-cols-2'] : 'max-w-md')}>
          {field.type === 'multi' && <p className="col-span-full text-[0.875rem] text-ink-muted">{field.maxPicks ? `Pick up to ${field.maxPicks}` : 'Pick as many as you like'}</p>}
          {options.map((opt, i) => {
            const on = picked.includes(opt);
            return (
              <button key={opt} type="button" role={field.type === 'multi' ? 'checkbox' : 'radio'} aria-checked={on} onClick={() => pick(opt)} className={cn(OPTION, page ? PAGE_OPTION(on) : optionState(on))}>
                {page ? <Mark on={on} square={field.type === 'multi'} /> : <KeyHint k={LETTERS[i] ?? '·'} on={on} />}
                <span className="flex-1">{opt}</span>
                {on && !page && <Check className="h-5 w-5 text-brand" aria-hidden />}
              </button>
            );
          })}
          {field.allowOther && (
            <input
              value={other}
              onChange={(e) => {
                const o = e.target.value;
                const known = picked.filter((p) => options.includes(p));
                setOther(o);
                onChange(field.type === 'multi' ? (o ? [...known, o] : known) : o);
              }}
              placeholder="Other: type it here"
              aria-label="Another answer"
              className={cn(OPTION, page ? PAGE_OPTION(Boolean(other)) : optionState(Boolean(other)), 'cursor-text placeholder:text-ink-faint')}
            />
          )}
        </div>
      );

    case 'dropdown':
      return (
        <select
          ref={inputRef}
          id={field.id}
          value={typeof value === 'string' ? value : ''}
          onChange={(e) => onChange(e.target.value)}
          aria-labelledby={`${field.id}-label`}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          className={cn('ed-select w-full text-[1rem]', page ? 'min-h-11' : 'h-12 max-w-md', invalid && 'border-accent')}
        >
          <option value="">Choose one…</option>
          {options.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      );

    case 'yesno':
      return (
        <div role="radiogroup" aria-labelledby={`${field.id}-label`} aria-describedby={describedBy} className="grid max-w-xs grid-cols-2 gap-2">
          {(['Yes', 'No'] as const).map((label) => {
            const on = value === (label === 'Yes');
            return (
              <button
                key={label}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => {
                  onChange(label === 'Yes');
                  window.setTimeout(() => onAdvance?.(), 260);
                }}
                className={cn(OPTION, page ? PAGE_OPTION(on) : optionState(on))}
              >
                {page ? <Mark on={on} square={false} /> : <KeyHint k={label[0]} on={on} />}
                {label}
              </button>
            );
          })}
        </div>
      );

    case 'rating':
      return (
        <div role="radiogroup" aria-labelledby={`${field.id}-label`} aria-describedby={describedBy} className="flex gap-1.5">
          {[1, 2, 3, 4, 5].map((n) => {
            const on = typeof value === 'number' && value >= n;
            return (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={value === n}
                aria-label={`${n} star${n === 1 ? '' : 's'}`}
                onClick={() => {
                  onChange(n);
                  window.setTimeout(() => onAdvance?.(), 260);
                }}
                className="grid h-14 w-12 place-items-center rounded-[12px] transition-transform sm:w-14 duration-150 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand motion-reduce:transition-none motion-reduce:hover:scale-100"
              >
                <Star className={cn('h-9 w-9', on ? 'fill-[#f6b51e] text-[#d99a0b]' : 'text-ink-faint')} strokeWidth={1.6} aria-hidden />
              </button>
            );
          })}
        </div>
      );

    case 'scale': {
      const lo = field.min ?? 0;
      const hi = field.max ?? 10;
      const steps = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
      return (
        <div className="max-w-xl">
          <div role="radiogroup" aria-labelledby={`${field.id}-label`} aria-describedby={describedBy} className={cn('grid gap-1.5 sm:[grid-template-columns:repeat(var(--steps),minmax(0,1fr))]', steps.length > 7 ? 'grid-cols-6' : '[grid-template-columns:repeat(var(--steps),minmax(0,1fr))]')} style={{ '--steps': steps.length } as React.CSSProperties}>
            {steps.map((n) => {
              const on = value === n;
              return (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => {
                    onChange(n);
                    window.setTimeout(() => onAdvance?.(), 260);
                  }}
                  className={cn('h-12 rounded-[8px] border text-[1rem] font-semibold nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand', optionState(on), on && 'bg-brand text-brand-contrast')}
                >
                  {n}
                </button>
              );
            })}
          </div>
          {(field.minLabel || field.maxLabel) && (
            <div className="mt-2 flex justify-between text-[0.8125rem] text-ink-muted">
              <span>{field.minLabel}</span>
              <span>{field.maxLabel}</span>
            </div>
          )}
        </div>
      );
    }

    default: {
      const type = field.type === 'email' ? 'email' : field.type === 'phone' ? 'tel' : field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : field.type === 'link' ? 'url' : 'text';
      const placeholder =
        field.placeholder ||
        { email: 'name@example.com', phone: '98765 43210', number: 'A number', link: 'https://', date: '', short: 'Type your answer here…' }[field.type as string] ||
        '';
      return (
        <input
          ref={inputRef}
          id={field.id}
          type={type}
          enterKeyHint="next"
          inputMode={field.type === 'phone' ? 'tel' : field.type === 'number' ? 'decimal' : undefined}
          autoComplete={field.prefill === 'name' ? 'name' : field.type === 'email' ? 'email' : field.type === 'phone' ? 'tel' : 'off'}
          value={value === null || value === undefined ? '' : String(value)}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          min={field.min}
          max={field.max}
          maxLength={field.maxLength}
          aria-labelledby={`${field.id}-label`}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          className={cn(textInput, field.type === 'date' && 'max-w-xs')}
        />
      );
    }
  }
};

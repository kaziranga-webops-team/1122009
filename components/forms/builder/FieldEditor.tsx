'use client';

import React, { useEffect, useRef } from 'react';
import { ArrowDown, ArrowUp, Copy, Plus, Trash2, X } from 'lucide-react';
import type { FieldType, FormField } from '@/lib/forms/types';
import { FIELD_TYPES, FORM_LIMITS, asKind, isLayout } from '@/lib/forms/logic';
import { cn } from '@/lib/core/utils';
import { FormButton } from '@/components/forms/ui/FormButton';
import { Switch } from '@/components/forms/ui/Switch';
import { FIELD_GROUPS, FIELD_ICONS, fieldTint } from './fieldIcons';
import { FieldExtras } from './FieldExtras';

const LABEL = 'block text-[0.8125rem] font-semibold text-ink-muted';
const ICON_BTN = 'grid h-10 w-10 shrink-0 place-items-center rounded-[8px] text-ink-muted transition-colors hover:bg-surface-sunken hover:text-ink disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand';

const nameOf = (t: FieldType) => FIELD_TYPES.find((x) => x.type === t)?.label ?? t;

/** What the words box is called and suggests, for the kinds that are not a plain question. */
const WORDS: Partial<Record<FieldType, [string, string]>> = {
  statement: ['Note', 'What should people read here?'],
  section: ['Section title', 'Personal details'],
  consent: ['What they agree to', 'I agree that…'],
};

/** The options of a pick-one, pick-any or dropdown question: a list, where Enter adds the next line. */
const Options: React.FC<{ field: FormField; set: (patch: Partial<FormField>) => void }> = ({ field, set }) => {
  const options = field.options ?? [];
  return (
    <fieldset className="space-y-2">
      <legend className={cn(LABEL, 'mb-1.5')}>Options</legend>
      {options.map((opt, i) => (
        <div key={i} className="flex items-center gap-1">
          <input
            value={opt}
            maxLength={FORM_LIMITS.option}
            onChange={(e) => set({ options: options.map((o, j) => (j === i ? e.target.value : o)) })}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return;
              e.preventDefault();
              const list = e.currentTarget.closest('fieldset');
              set({ options: [...options.slice(0, i + 1), '', ...options.slice(i + 1)] });
              requestAnimationFrame(() => list?.querySelectorAll<HTMLInputElement>('input')[i + 1]?.focus());
            }}
            aria-label={`Option ${i + 1}`}
            className="ed-field h-10"
          />
          <button type="button" className={ICON_BTN} onClick={() => set({ options: options.filter((_, j) => j !== i) })} disabled={options.length <= 1} aria-label={`Remove option ${i + 1}`}>
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-2">
        <FormButton variant="outline" size="md" icon={Plus} onClick={() => set({ options: [...options, `Option ${options.length + 1}`] })}>
          Add option
        </FormButton>
        {field.type !== 'dropdown' && (
          <FormButton variant="quiet" size="md" aria-pressed={Boolean(field.allowOther)} onClick={() => set({ allowOther: !field.allowOther })}>
            {field.allowOther ? 'Remove "Other"' : 'Add "Other"'}
          </FormButton>
        )}
      </div>
    </fieldset>
  );
};

/** The ends of a scale, or the smallest and largest number allowed. */
const Range: React.FC<{ field: FormField; set: (patch: Partial<FormField>) => void }> = ({ field, set }) => {
  const scale = field.type === 'scale';
  const number = (v: string) => (v === '' ? undefined : Number(v));
  return (
    <div className="grid grid-cols-2 gap-3">
      <label className="space-y-1.5">
        <span className={LABEL}>{scale ? 'Starts at' : 'Smallest'}</span>
        <input type="number" value={field.min ?? ''} onChange={(e) => set({ min: number(e.target.value) })} className="ed-field h-10" />
      </label>
      <label className="space-y-1.5">
        <span className={LABEL}>{scale ? 'Ends at' : 'Largest'}</span>
        <input type="number" value={field.max ?? ''} onChange={(e) => set({ max: number(e.target.value) })} className="ed-field h-10" />
      </label>
      {scale && (
        <>
          <input value={field.minLabel ?? ''} onChange={(e) => set({ minLabel: e.target.value })} placeholder="Low end words" aria-label="Words under the low end" className="ed-field h-10" />
          <input value={field.maxLabel ?? ''} onChange={(e) => set({ maxLabel: e.target.value })} placeholder="High end words" aria-label="Words under the high end" className="ed-field h-10" />
        </>
      )}
    </div>
  );
};

/**
 * The question being edited, in its place in the list: its kind (which can be
 * changed), its words, what that kind needs, the rarer settings folded away,
 * and one row at the bottom for "needs an answer", copy and delete.
 *
 * Radii: card 12px; inner controls 8px.
 */
export const FieldEditor: React.FC<{
  field: FormField;
  earlier: FormField[];
  onChange: (f: FormField) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onDone: () => void;
  onMove: (dir: -1 | 1) => void;
  first: boolean;
  last: boolean;
}> = ({ field, earlier, onChange, onDuplicate, onDelete, onDone, onMove, first, last }) => {
  const Icon = FIELD_ICONS[field.type];
  const set = (patch: Partial<FormField>) => onChange({ ...field, ...patch });
  const card = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLTextAreaElement>(null);

  // Opening one closes another, which can push this one off the screen: bring
  // it back. The keyboard opens by itself only for a new question, so on a
  // phone it does not cover one you opened to look at.
  useEffect(() => {
    if (!words.current?.value || window.matchMedia('(pointer: fine)').matches) words.current?.focus({ preventScroll: true });
    const { top, height } = card.current!.getBoundingClientRect();
    if (top < 72 || top + Math.min(height, 240) > window.innerHeight - 96) card.current!.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, []);

  const [wordsName, wordsHint] = WORDS[field.type] ?? ['Question', 'What do you want to ask?'];

  return (
    <div ref={card} className="scroll-mt-20 space-y-3.5 rounded-[12px] border-2 border-brand bg-surface-raised p-3 shadow-e-2 sm:space-y-4 sm:p-4" role="group" aria-label="Editing a question">
      <div className="flex items-center gap-3">
        <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-[8px]', fieldTint(field.type))}>
          <Icon className="h-4 w-4" aria-hidden />
        </span>
        <select value={field.type} onChange={(e) => onChange(asKind(field, e.target.value as FieldType))} aria-label="Kind of question" className="ed-select h-10 w-auto min-w-0 flex-1 font-semibold sm:flex-none">
          {FIELD_GROUPS.map((g) => (
            <optgroup key={g.title} label={g.title}>
              {g.types.map((t) => (
                <option key={t} value={t}>{nameOf(t)}</option>
              ))}
            </optgroup>
          ))}
        </select>
        <FormButton variant="quiet" size="md" className="ml-auto hidden sm:inline-flex" onClick={onDone}>
          Done
        </FormButton>
      </div>

      <div className="space-y-1.5">
        <label className={LABEL} htmlFor={`${field.id}-q`}>{wordsName}</label>
        <textarea
          id={`${field.id}-q`}
          ref={words}
          rows={field.type === 'statement' || field.type === 'consent' ? 3 : 1}
          value={field.label}
          maxLength={FORM_LIMITS.label}
          onChange={(e) => set({ label: e.target.value })}
          placeholder={wordsHint}
          className="ed-field resize-none text-[1rem] font-semibold [field-sizing:content]"
        />
      </div>

      {field.type !== 'statement' && (
        <div className="space-y-1.5">
          <label className={LABEL} htmlFor={`${field.id}-h`}>
            {field.type === 'section' ? 'Description' : 'Help line'} <span className="font-normal text-ink-faint">(optional)</span>
          </label>
          <input id={`${field.id}-h`} value={field.help ?? ''} maxLength={FORM_LIMITS.help} onChange={(e) => set({ help: e.target.value })} placeholder={field.type === 'section' ? 'A line under the title' : 'A hint under the question'} className="ed-field h-10" />
        </div>
      )}

      {(field.type === 'choice' || field.type === 'multi' || field.type === 'dropdown') && <Options field={field} set={set} />}
      {(field.type === 'number' || field.type === 'scale') && <Range field={field} set={set} />}
      <FieldExtras field={field} earlier={earlier} set={set} />

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-3">
        {isLayout(field.type) ? (
          <span className="max-sm:hidden" />
        ) : (
          <Switch checked={Boolean(field.required)} onChange={(v) => set({ required: v })} label={<span className="text-[0.875rem]">Needs an answer</span>} className="gap-3 max-sm:w-full sm:w-auto sm:[&>span:first-child]:order-2" />
        )}
        <div className="flex max-sm:w-full">
          {/* Dragging a long way is hard with a thumb, so phones get two arrows. */}
          <button type="button" className={cn(ICON_BTN, 'sm:hidden')} onClick={() => onMove(-1)} disabled={first} aria-label="Move up">
            <ArrowUp className="h-4 w-4" aria-hidden />
          </button>
          <button type="button" className={cn(ICON_BTN, 'sm:hidden')} onClick={() => onMove(1)} disabled={last} aria-label="Move down">
            <ArrowDown className="h-4 w-4" aria-hidden />
          </button>
          <button type="button" className={ICON_BTN} onClick={onDuplicate} aria-label="Copy question" title="Copy question">
            <Copy className="h-4 w-4" aria-hidden />
          </button>
          <button type="button" className={cn(ICON_BTN, 'hover:bg-signal-danger/10 hover:text-signal-danger')} onClick={onDelete} aria-label="Delete question" title="Delete question">
            <Trash2 className="h-4 w-4" aria-hidden />
          </button>
          <FormButton size="md" className="ml-auto sm:hidden" onClick={onDone}>
            Done
          </FormButton>
        </div>
      </div>
    </div>
  );
};

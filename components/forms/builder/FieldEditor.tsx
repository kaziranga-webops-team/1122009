'use client';

import React from 'react';
import { ArrowDown, ArrowUp, Copy, GitBranch, GripVertical, Plus, Trash2, X } from 'lucide-react';
import type { FormField, PrefillKey } from '@/lib/forms/types';
import { FIELD_TYPES, FORM_LIMITS, isLayout } from '@/lib/forms/logic';
import { cn } from '@/lib/core/utils';
import { FIELD_ICONS } from './fieldIcons';
import { Switch } from '@/components/forms/ui/Switch';

const LABEL = 'block text-[0.8125rem] font-semibold text-ink-muted';
const INPUT = 'ed-field h-10 text-[0.9375rem]';
const ICON_BTN = 'grid h-9 w-9 place-items-center rounded-[8px] text-ink-muted transition-colors hover:bg-surface-sunken hover:text-ink disabled:opacity-30';

const PREFILLS: { key: PrefillKey | ''; label: string }[] = [
  { key: '', label: 'Nothing' },
  { key: 'name', label: 'Their name' },
  { key: 'email', label: 'Their email' },
  { key: 'phone', label: 'Their phone' },
  { key: 'region', label: 'Their region' },
  { key: 'roll', label: 'Their roll number' },
];

/** A compact switch for the question card: the label sits beside the switch, not across the card. */
function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <Switch checked={on} onChange={onChange} label={<span className="text-[0.875rem] font-medium">{label}</span>} className="w-auto justify-start gap-3 [&>span:first-child]:order-2" />;
}

/**
 * One question in the builder. Closed: a row with its number, kind and words.
 * Open: everything about it, edited in place (no dialogs): the words, the
 * kind's own settings, "only ask if", required, and move / copy / delete.
 *
 * Radii: card 12px; inner controls 8px.
 */
export const FieldEditor: React.FC<{
  field: FormField;
  index: number;
  number: number | null;
  open: boolean;
  earlier: FormField[];
  onOpen: () => void;
  onChange: (f: FormField) => void;
  onMove: (dir: -1 | 1) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  isFirst: boolean;
  isLast: boolean;
}> = ({ field, index, number, open, earlier, onOpen, onChange, onMove, onDuplicate, onDelete, isFirst, isLast }) => {
  const Icon = FIELD_ICONS[field.type];
  const kind = FIELD_TYPES.find((t) => t.type === field.type)?.label ?? field.type;
  const set = (patch: Partial<FormField>) => onChange({ ...field, ...patch });
  const hasOptions = field.type === 'choice' || field.type === 'multi' || field.type === 'dropdown';
  // "Only ask if" can point at earlier pick-one, pick-any, dropdown and yes/no questions.
  const conditionSources = earlier.filter((f) => ['choice', 'multi', 'dropdown', 'yesno'].includes(f.type));
  const source = conditionSources.find((f) => f.id === field.showIf?.fieldId);
  const sourceOptions = source ? (source.type === 'yesno' ? ['Yes', 'No'] : source.options ?? []) : [];

  if (!open) {
    return (
      <button
        type="button"
        onClick={onOpen}
        className="group flex w-full items-center gap-3 rounded-[12px] border border-hairline bg-surface-raised px-3 py-3 text-left transition-colors hover:border-hairline-strong"
      >
        <GripVertical className="h-4 w-4 shrink-0 text-ink-faint" aria-hidden />
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[8px] bg-brand/10 text-brand">
          <Icon className="h-4 w-4" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[0.9375rem] font-semibold text-ink">
            {number !== null && <span className="mr-1.5 text-ink-faint nums">{number}.</span>}
            {field.label || <span className="text-ink-faint">Untitled question</span>}
            {field.required && <span className="text-accent"> *</span>}
          </span>
          <span className="flex items-center gap-1.5 text-[0.75rem] text-ink-muted">
            {kind}
            {field.showIf && (
              <span className="inline-flex items-center gap-1 text-brand">
                <GitBranch className="h-3 w-3" aria-hidden /> Only sometimes
              </span>
            )}
          </span>
        </span>
      </button>
    );
  }

  return (
    <div className="relative space-y-4 overflow-hidden rounded-[12px] border border-hairline bg-surface-raised p-4 pl-5 shadow-e-1" aria-label={`Question ${index + 1}`}>
      {/* The question being edited: a bar down its left edge (as in Google Forms), not a heavy frame. */}
      <span aria-hidden className="absolute inset-y-0 left-0 w-1 bg-brand" />
      <div className="flex items-center gap-2">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[8px] bg-brand/10 text-brand">
          <Icon className="h-4 w-4" aria-hidden />
        </span>
        <span className="flex-1 text-[0.8125rem] font-semibold text-ink-muted">{kind}</span>
        <button type="button" className={ICON_BTN} onClick={() => onMove(-1)} disabled={isFirst} aria-label="Move up">
          <ArrowUp className="h-4 w-4" aria-hidden />
        </button>
        <button type="button" className={ICON_BTN} onClick={() => onMove(1)} disabled={isLast} aria-label="Move down">
          <ArrowDown className="h-4 w-4" aria-hidden />
        </button>
        <button type="button" className={ICON_BTN} onClick={onDuplicate} aria-label="Copy question">
          <Copy className="h-4 w-4" aria-hidden />
        </button>
        <button type="button" className={cn(ICON_BTN, 'hover:bg-signal-danger/10 hover:text-signal-danger')} onClick={onDelete} aria-label="Delete question">
          <Trash2 className="h-4 w-4" aria-hidden />
        </button>
      </div>

      <div className="space-y-1.5">
        <label className={LABEL} htmlFor={`${field.id}-q`}>{field.type === 'statement' ? 'Note' : field.type === 'section' ? 'Section title' : field.type === 'consent' ? 'What they agree to' : 'Question'}</label>
        <textarea
          id={`${field.id}-q`}
          autoFocus
          rows={field.type === 'statement' || field.type === 'consent' ? 3 : field.type === 'section' ? 1 : 2}
          value={field.label}
          maxLength={FORM_LIMITS.label}
          onChange={(e) => set({ label: e.target.value })}
          placeholder={field.type === 'statement' ? 'What should people read here?' : field.type === 'section' ? 'Personal details' : field.type === 'consent' ? 'I agree that…' : 'What do you want to ask?'}
          className="ed-field resize-none text-[1rem] font-semibold"
        />
      </div>

      {field.type !== 'statement' && (
        <div className="space-y-1.5">
          <label className={LABEL} htmlFor={`${field.id}-h`}>{field.type === 'section' ? 'Description' : 'Help line'} <span className="font-normal text-ink-faint">(optional)</span></label>
          <input id={`${field.id}-h`} value={field.help ?? ''} maxLength={FORM_LIMITS.help} onChange={(e) => set({ help: e.target.value })} placeholder="A hint under the question" className={INPUT} />
        </div>
      )}

      {hasOptions && (
        <fieldset className="space-y-2">
          <legend className={LABEL}>Options</legend>
          {(field.options ?? []).map((opt, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                value={opt}
                maxLength={FORM_LIMITS.option}
                onChange={(e) => set({ options: (field.options ?? []).map((o, j) => (j === i ? e.target.value : o)) })}
                onKeyDown={(e) => {
                  // Enter adds the next option, as in a list.
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    const next = [...(field.options ?? [])];
                    next.splice(i + 1, 0, '');
                    set({ options: next });
                  }
                }}
                aria-label={`Option ${i + 1}`}
                className={INPUT}
              />
              <button type="button" className={ICON_BTN} onClick={() => set({ options: (field.options ?? []).filter((_, j) => j !== i) })} disabled={(field.options ?? []).length <= 1} aria-label={`Remove option ${i + 1}`}>
                <X className="h-4 w-4" aria-hidden />
              </button>
            </div>
          ))}
          <div className="flex flex-wrap items-center gap-x-4">
            <button type="button" onClick={() => set({ options: [...(field.options ?? []), `Option ${(field.options ?? []).length + 1}`] })} className="inline-flex h-10 items-center gap-1.5 text-[0.875rem] font-semibold text-brand">
              <Plus className="h-4 w-4" aria-hidden /> Add option
            </button>
            {field.type !== 'dropdown' && <Toggle on={Boolean(field.allowOther)} onChange={(v) => set({ allowOther: v })} label='Add "Other"' />}
          </div>
          {field.type === 'multi' && (
            <label className="flex items-center gap-2 text-[0.875rem] text-ink">
              Most picks
              <input type="number" min={1} value={field.maxPicks ?? ''} onChange={(e) => set({ maxPicks: e.target.value ? Number(e.target.value) : undefined })} placeholder="Any" className={cn(INPUT, 'w-20')} />
            </label>
          )}
        </fieldset>
      )}

      {(field.type === 'number' || field.type === 'scale') && (
        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1.5">
            <span className={LABEL}>{field.type === 'scale' ? 'Starts at' : 'Smallest'}</span>
            <input type="number" value={field.min ?? ''} onChange={(e) => set({ min: e.target.value === '' ? undefined : Number(e.target.value) })} className={INPUT} />
          </label>
          <label className="space-y-1.5">
            <span className={LABEL}>{field.type === 'scale' ? 'Ends at' : 'Largest'}</span>
            <input type="number" value={field.max ?? ''} onChange={(e) => set({ max: e.target.value === '' ? undefined : Number(e.target.value) })} className={INPUT} />
          </label>
          {field.type === 'scale' && (
            <>
              <input value={field.minLabel ?? ''} onChange={(e) => set({ minLabel: e.target.value })} placeholder="Low end words" aria-label="Words under the low end" className={INPUT} />
              <input value={field.maxLabel ?? ''} onChange={(e) => set({ maxLabel: e.target.value })} placeholder="High end words" aria-label="Words under the high end" className={INPUT} />
            </>
          )}
        </div>
      )}

      {(field.type === 'short' || field.type === 'long') && (
        <label className="flex items-center gap-2 text-[0.875rem] text-ink">
          Most characters
          <input type="number" min={10} value={field.maxLength ?? ''} onChange={(e) => set({ maxLength: e.target.value ? Number(e.target.value) : undefined })} placeholder="Any" className={cn(INPUT, 'w-24')} />
        </label>
      )}

      {['short', 'email', 'phone'].includes(field.type) && (
        <label className="flex flex-wrap items-center gap-2 text-[0.875rem] text-ink">
          Fill in from their profile
          <select value={field.prefill ?? ''} onChange={(e) => set({ prefill: (e.target.value || undefined) as PrefillKey | undefined })} className="ed-select h-10 w-auto">
            {PREFILLS.map((p) => (
              <option key={p.key} value={p.key}>{p.label}</option>
            ))}
          </select>
        </label>
      )}

      {conditionSources.length > 0 && (
        <div className="space-y-2 rounded-[8px] bg-surface-sunken p-3">
          <Toggle
            on={Boolean(field.showIf)}
            onChange={(v) => set({ showIf: v ? { fieldId: conditionSources[conditionSources.length - 1].id, equals: '' } : null })}
            label="Only ask this sometimes"
          />
          {field.showIf && (
            <div className="flex flex-wrap items-center gap-2 text-[0.875rem] text-ink">
              when
              <select value={field.showIf.fieldId} onChange={(e) => set({ showIf: { fieldId: e.target.value, equals: '' } })} className="ed-select h-10 w-auto max-w-[14rem]" aria-label="Which earlier question">
                {conditionSources.map((s) => (
                  <option key={s.id} value={s.id}>{s.label || 'Untitled question'}</option>
                ))}
              </select>
              is
              <select value={field.showIf.equals} onChange={(e) => set({ showIf: { ...field.showIf!, equals: e.target.value } })} className="ed-select h-10 w-auto" aria-label="Which answer">
                <option value="">Choose an answer</option>
                {sourceOptions.map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      {!isLayout(field.type) && (
        <div className="border-t border-hairline pt-3">
          <Toggle on={Boolean(field.required)} onChange={(v) => set({ required: v })} label="Needs an answer" />
        </div>
      )}
    </div>
  );
};

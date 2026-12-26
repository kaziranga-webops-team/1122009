'use client';

import React from 'react';
import { ChevronDown } from 'lucide-react';
import type { FormField, PrefillKey } from '@/lib/forms/types';
import { CONDITION_TYPES } from '@/lib/forms/logic';
import { cn } from '@/lib/core/utils';
import { Switch } from '@/components/forms/ui/Switch';

const ROW = 'flex flex-wrap items-center justify-between gap-2 text-[0.9375rem] text-ink';
const NUMBER = 'ed-field h-10 w-24';

const PREFILLS: { key: PrefillKey | ''; label: string }[] = [
  { key: '', label: 'Nothing' },
  { key: 'name', label: 'Their name' },
  { key: 'email', label: 'Their email' },
  { key: 'phone', label: 'Their phone' },
  { key: 'region', label: 'Their region' },
  { key: 'roll', label: 'Their roll number' },
];

/** The settings a question rarely needs, folded away until asked for (open already when one is in use). */
export const FieldExtras: React.FC<{ field: FormField; earlier: FormField[]; set: (patch: Partial<FormField>) => void }> = ({ field, earlier, set }) => {
  // "Only ask this sometimes" looks at an earlier question with set answers.
  const sources = earlier.filter((f) => CONDITION_TYPES.includes(f.type));
  const source = sources.find((f) => f.id === field.showIf?.fieldId);
  const answers = source ? (source.type === 'yesno' ? ['Yes', 'No'] : source.options ?? []) : [];

  const canPrefill = field.type === 'short' || field.type === 'email' || field.type === 'phone';
  const hasLength = field.type === 'short' || field.type === 'long';
  const hasPicks = field.type === 'multi';
  if (!canPrefill && !hasLength && !hasPicks && !sources.length) return null;
  const inUse = Boolean(field.prefill || field.maxLength || field.maxPicks || field.showIf);

  return (
    <details open={inUse || undefined} className="group/more rounded-[10px] bg-surface-sunken">
      <summary className="kz-focus flex h-11 cursor-pointer list-none items-center justify-between rounded-[10px] px-3 text-[0.875rem] font-semibold text-ink [&::-webkit-details-marker]:hidden">
        More settings
        <ChevronDown className="h-4 w-4 text-ink-muted transition-transform group-open/more:rotate-180 motion-reduce:transition-none" aria-hidden />
      </summary>
      <div className="space-y-3 px-3 pb-3">
        {canPrefill && (
          <label className={ROW}>
            Fill in from their profile
            <select value={field.prefill ?? ''} onChange={(e) => set({ prefill: (e.target.value || undefined) as PrefillKey | undefined })} className="ed-select h-10 w-auto">
              {PREFILLS.map((p) => (
                <option key={p.key} value={p.key}>{p.label}</option>
              ))}
            </select>
          </label>
        )}
        {hasLength && (
          <label className={ROW}>
            Longest answer, in characters
            <input type="number" min={10} value={field.maxLength ?? ''} onChange={(e) => set({ maxLength: e.target.value ? Number(e.target.value) : undefined })} placeholder="Any" className={NUMBER} />
          </label>
        )}
        {hasPicks && (
          <label className={ROW}>
            Most they can pick
            <input type="number" min={1} value={field.maxPicks ?? ''} onChange={(e) => set({ maxPicks: e.target.value ? Number(e.target.value) : undefined })} placeholder="Any" className={NUMBER} />
          </label>
        )}
        {sources.length > 0 && (
          <div className="space-y-2">
            <Switch checked={Boolean(field.showIf)} onChange={(v) => set({ showIf: v ? { fieldId: sources[sources.length - 1].id, equals: '' } : null })} label={<span className="font-normal">Only ask this sometimes</span>} />
            {field.showIf && (
              <div className="flex flex-wrap items-center gap-2 text-[0.875rem] text-ink">
                when
                <select value={field.showIf.fieldId} onChange={(e) => set({ showIf: { fieldId: e.target.value, equals: '' } })} className="ed-select h-10 w-auto max-w-[14rem]" aria-label="Which earlier question">
                  {sources.map((s) => (
                    <option key={s.id} value={s.id}>{s.label || 'Untitled question'}</option>
                  ))}
                </select>
                is
                <select value={field.showIf.equals} onChange={(e) => set({ showIf: { ...field.showIf!, equals: e.target.value } })} className={cn('ed-select h-10 w-auto', !field.showIf.equals && 'border-accent')} aria-label="Which answer">
                  <option value="">Choose an answer</option>
                  {answers.map((o) => (
                    <option key={o} value={o}>{o}</option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )}
      </div>
    </details>
  );
};

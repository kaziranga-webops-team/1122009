'use client';

import React from 'react';
import { AlertCircle } from 'lucide-react';
import type { AnswerValue, FormField } from '@/lib/forms/types';
import { cn } from '@/lib/core/utils';
import { FieldInput } from './FieldInput';

/** What is wrong with an answer, under it. */
export const Problem: React.FC<{ id: string; children: React.ReactNode }> = ({ id, children }) => (
  <p id={`${id}-problem`} role="alert" className="flex items-center gap-1.5 text-[0.875rem] font-medium text-accent">
    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden /> {children}
  </p>
);

/** Types answered in one box, which their words can name directly. */
const BOX = new Set<FormField['type']>(['short', 'long', 'email', 'phone', 'number', 'date', 'link', 'dropdown']);

/** One question on an all-at-once form: its words, a help line, the answer, and what is wrong with it. */
export const Question: React.FC<{
  field: FormField;
  value: AnswerValue | undefined;
  problem?: string;
  half: boolean;
  onChange: (v: AnswerValue) => void;
  onLeave: () => void;
}> = ({ field: f, value, problem, half, onChange, onLeave }) => {
  const place = cn('scroll-mt-24', !half && 'sm:col-span-2');

  if (f.type === 'statement')
    return <p id={`q-${f.id}`} className={cn(place, 'whitespace-pre-line rounded-[10px] bg-surface-sunken px-4 py-3 text-[0.9375rem] leading-relaxed text-ink')}>{f.label}</p>;

  const answer = <FieldInput field={f} value={value} onChange={onChange} invalid={Boolean(problem)} mode="page" />;
  const star = f.required && <span className="text-accent" aria-label="needs an answer"> *</span>;

  if (f.type === 'consent')
    return (
      <div id={`q-${f.id}`} role="group" aria-label="Agreement" className={cn(place, 'space-y-2')}>
        {f.help && <p className="text-[0.9375rem] text-ink-muted">{f.help}</p>}
        {answer}
        {problem && <Problem id={f.id}>{problem}</Problem>}
      </div>
    );

  const Words = BOX.has(f.type) ? 'label' : 'p';
  return (
    <div id={`q-${f.id}`} className={cn(place, 'space-y-2')} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && onLeave()}>
      <div>
        <Words id={`${f.id}-label`} {...(Words === 'label' ? { htmlFor: f.id } : {})} className="block text-[1rem] font-semibold leading-snug text-ink">
          {f.label}
          {star}
        </Words>
        {f.help && <p className="mt-0.5 text-[0.875rem] text-ink-muted">{f.help}</p>}
      </div>
      {answer}
      {problem && <Problem id={f.id}>{problem}</Problem>}
    </div>
  );
};

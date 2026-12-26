'use client';

import React from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import type { AnswerValue, FormField } from '@/lib/forms/types';
import { isLayout } from '@/lib/forms/logic';
import { FieldInput } from './FieldInput';
import { Problem } from './Question';

/** One question filling the screen, big: its number, its words, the answer. Also the builder's preview of it. */
export const StepQuestion: React.FC<{
  field: FormField;
  number: number;
  value: AnswerValue | undefined;
  problem: string | null;
  prefilled: boolean;
  active: boolean;
  onChange: (v: AnswerValue) => void;
  onAdvance?: () => void;
}> = ({ field, number, value, problem, prefilled, active, onChange, onAdvance }) => (
  <>
    <div className="space-y-2">
      <h2
        id={`${field.id}-label`}
        className={field.type === 'section' ? 'kz-serif text-[2rem] leading-tight text-ink sm:text-[2.5rem]' : 'flex gap-3 text-[1.5rem] font-semibold leading-snug text-ink sm:text-[1.875rem]'}
      >
        {!isLayout(field.type) && (
          <span className="mt-1.5 inline-flex shrink-0 items-center self-start gap-1 text-[0.875rem] font-bold text-brand nums sm:mt-2.5" aria-hidden>
            {number}
            <ArrowRight className="h-3.5 w-3.5" />
          </span>
        )}
        <span className="whitespace-pre-line">
          {field.label}
          {field.required && <span className="text-accent"> *</span>}
        </span>
      </h2>
      {field.help && <p className="text-[1rem] text-ink-muted sm:pl-9">{field.help}</p>}
      {prefilled && (
        <p className="inline-flex items-center gap-1.5 text-[0.8125rem] text-ink-muted sm:ml-9">
          <Sparkles className="h-3.5 w-3.5" aria-hidden /> From your profile. Change it if you like.
        </p>
      )}
    </div>
    <div className="space-y-3 sm:pl-9">
      <FieldInput field={field} value={value} onChange={onChange} onAdvance={onAdvance} active={active} invalid={Boolean(problem)} />
      {problem && <Problem id={field.id}>{problem}</Problem>}
    </div>
  </>
);

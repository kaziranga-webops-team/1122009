'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowRight, Clock, ListChecks, RotateCcw, Sparkles, UserRound } from 'lucide-react';
import type { Answers, FormDoc } from '@/lib/forms/types';
import { answerable, problemsIn, visibleFields } from '@/lib/forms/logic';
import { GamosaBorder } from '@/components/portal/patterns/Bands';
import { cn } from '@/lib/core/utils';
import { FieldInput } from './FieldInput';
import { FormButton } from '@/components/forms/ui/FormButton';

const CARD = 'rounded-[16px] border bg-surface-raised p-5 sm:p-6';
const dateFmt = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

const isAnswered = (v: Answers[string] | undefined) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length);

/**
 * Every question at a glance (Google Forms' way, which members prefer for
 * forms they fill once): a header card with what the form is, how long it
 * takes and who is filling it in, then one card per question, then Send.
 * Questions appear and vanish with their conditions. Problems show on Send,
 * on each card, and the page scrolls to the first.
 *
 * Radii: cards 16px; the header's gamosa band is the one pattern moment.
 */
export const PageFlow: React.FC<{
  form: FormDoc;
  answers: Answers;
  prefilled: Set<string>;
  onChange: (id: string, v: Answers[string]) => void;
  onSubmit: () => void;
  onClear: () => void;
  sending: boolean;
  serverProblems: Record<string, string>;
  onProgress: (fraction: number) => void;
  who: { name: string; email: string } | null;
}> = ({ form, answers, prefilled, onChange, onSubmit, onClear, sending, serverProblems, onProgress, who }) => {
  const fields = useMemo(() => visibleFields(form, answers), [form, answers]);
  const [problems, setProblems] = useState<Record<string, string>>({});

  useEffect(() => setProblems(serverProblems), [serverProblems]);

  const questions = answerable(fields);
  const done = questions.filter((f) => isAnswered(answers[f.id])).length;
  useEffect(() => onProgress(questions.length ? done / questions.length : 0), [done, questions.length, onProgress]);

  const minutes = Math.max(1, Math.round((questions.length * 12) / 60));
  const hasRequired = questions.some((f) => f.required);

  const send = () => {
    const p = problemsIn(form, answers);
    setProblems(p);
    const first = fields.find((f) => p[f.id]);
    if (first) {
      document.getElementById(`q-${first.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    onSubmit();
  };

  let n = 0;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        send();
      }}
      className="space-y-4"
      noValidate
    >
      <header className={cn(CARD, 'overflow-hidden border-hairline p-0 sm:p-0')}>
        <GamosaBorder />
        <div className="space-y-3 p-5 sm:p-6">
          <h1 className="kz-serif text-[2rem] leading-[1.1] text-ink sm:text-[2.5rem]">{form.title}</h1>
          {form.description && <p className="whitespace-pre-line text-[1.0625rem] leading-relaxed text-ink-muted">{form.description}</p>}
          <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-[0.875rem] text-ink-muted">
            <li className="inline-flex items-center gap-1.5">
              <ListChecks className="h-4 w-4" aria-hidden /> {questions.length} question{questions.length === 1 ? '' : 's'}
            </li>
            <li className="inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4" aria-hidden /> About {minutes} minute{minutes === 1 ? '' : 's'}
            </li>
            {form.settings.closesAt && <li className="nums">Closes {dateFmt.format(new Date(form.settings.closesAt))}</li>}
          </ul>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-3 text-[0.8125rem] text-ink-muted">
            {who ? (
              <span className="inline-flex items-center gap-1.5">
                <UserRound className="h-4 w-4" aria-hidden /> Filling in as <span className="font-semibold text-ink">{who.name || who.email}</span>
                {who.name && who.email && <span className="hidden sm:inline">({who.email})</span>}
              </span>
            ) : (
              <span>Not signed in</span>
            )}
            {hasRequired && <span><span className="text-accent">*</span> needs an answer</span>}
          </div>
        </div>
      </header>

      {fields.map((f) => {
        if (f.type !== 'statement' && f.type !== 'section') n++;
        const problem = problems[f.id];
        if (f.type === 'section') {
          // A new part of the form: a heading between the cards, not a card.
          return (
            <section key={f.id} id={`q-${f.id}`} aria-labelledby={`${f.id}-label`} className="space-y-1 px-1 pt-6">
              <h2 id={`${f.id}-label`} className="kz-serif text-[1.625rem] leading-tight text-ink">{f.label}</h2>
              {f.help && <p className="whitespace-pre-line text-[0.9375rem] text-ink-muted">{f.help}</p>}
            </section>
          );
        }
        if (f.type === 'consent') {
          return (
            <section key={f.id} id={`q-${f.id}`} aria-label="Agreement" className={cn(CARD, 'scroll-mt-24 space-y-3', problem ? 'border-accent/60' : 'border-hairline')}>
              {f.help && <p className="text-[0.9375rem] text-ink-muted">{f.help}</p>}
              <FieldInput field={f} value={answers[f.id]} onChange={(v) => { setProblems((p) => { const { [f.id]: _gone, ...rest } = p; return rest; }); onChange(f.id, v); }} invalid={Boolean(problem)} mode="page" />
              {problem && (
                <p id={`${f.id}-problem`} role="alert" className="inline-flex items-center gap-1.5 text-[0.875rem] font-medium text-accent">
                  <AlertCircle className="h-4 w-4" aria-hidden /> {problem}
                </p>
              )}
            </section>
          );
        }
        if (f.type === 'statement') {
          return (
            <section key={f.id} id={`q-${f.id}`} className={cn(CARD, 'border-hairline border-l-4 border-l-brand')}>
              <p className="whitespace-pre-line text-[1.0625rem] text-ink">{f.label}</p>
            </section>
          );
        }
        return (
          <section key={f.id} id={`q-${f.id}`} aria-labelledby={`${f.id}-label`} className={cn(CARD, 'scroll-mt-24 space-y-4 transition-colors', problem ? 'border-accent/60' : 'border-hairline')}>
            <div className="space-y-1.5">
              <h2 id={`${f.id}-label`} className="text-[1.125rem] font-semibold leading-snug text-ink">
                <span className="sr-only">Question {n}: </span>
                {f.label}
                {f.required && <span className="text-accent"> *</span>}
              </h2>
              {f.help && <p className="text-[0.9375rem] text-ink-muted">{f.help}</p>}
              {prefilled.has(f.id) && (
                <p className="inline-flex items-center gap-1.5 text-[0.8125rem] text-brand">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden /> Filled from your profile
                </p>
              )}
            </div>
            <FieldInput
              field={f}
              value={answers[f.id]}
              onChange={(v) => {
                setProblems((p) => {
                  const { [f.id]: _gone, ...rest } = p;
                  return rest;
                });
                onChange(f.id, v);
              }}
              invalid={Boolean(problem)}
              mode="page"
            />
            {problem && (
              <p id={`${f.id}-problem`} role="alert" className="inline-flex items-center gap-1.5 text-[0.875rem] font-medium text-accent">
                <AlertCircle className="h-4 w-4" aria-hidden /> {problem}
              </p>
            )}
          </section>
        );
      })}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <FormButton type="submit" disabled={sending} trailing={sending ? undefined : ArrowRight} className="min-w-[8rem]">
          {sending ? 'Sending…' : 'Send'}
        </FormButton>
        <div className="flex items-center gap-3 text-[0.875rem] text-ink-muted">
          <span className="nums">
            {done} of {questions.length} answered
          </span>
          <FormButton variant="quiet" size="md" icon={RotateCcw} onClick={onClear}>
            Clear form
          </FormButton>
        </div>
      </div>
    </form>
  );
};

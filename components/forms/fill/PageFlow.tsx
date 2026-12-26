'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, CalendarClock, Clock, ListChecks, RotateCcw, Sparkles, UserRound } from 'lucide-react';
import type { AnswerValue, Answers, FormDoc } from '@/lib/forms/types';
import { answerable, normalise, problemWith, problemsIn, visibleFields } from '@/lib/forms/logic';
import { FormButton } from '@/components/forms/ui/FormButton';
import { FORM_TITLE } from './Screens';
import { Question } from './Question';
import { sheetsOf, sideBySide } from './sheets';

const dateFmt = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

const isAnswered = (v: Answers[string] | undefined) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length);

/** The top of an all-at-once form: its name and a few facts, straight on the form's colour. */
const FormTop: React.FC<{ form: FormDoc; count: number; who: { name: string; email: string } | null }> = ({ form, count, who }) => {
  const minutes = Math.max(1, Math.round((count * 12) / 60));
  const facts: [React.ElementType, React.ReactNode][] = [
    [ListChecks, `${count} question${count === 1 ? '' : 's'}, about ${minutes} minute${minutes === 1 ? '' : 's'}`],
    ...(form.settings.closesAt ? ([[CalendarClock, `Closes ${dateFmt.format(new Date(form.settings.closesAt))}`]] as [React.ElementType, string][]) : []),
    ...(who ? ([[UserRound, `Filling in as ${who.name || who.email}`]] as [React.ElementType, string][]) : []),
  ];
  return (
    <header className="space-y-2 px-1 pb-1 pt-1 sm:space-y-3 sm:px-0 sm:pb-4 sm:pt-6">
      <h1 className={`${FORM_TITLE} text-balance text-[1.75rem] sm:text-[3rem]`}>{form.title}</h1>
      {form.description && <p className="max-w-xl whitespace-pre-line text-[1rem] leading-normal text-ink sm:text-[1.0625rem] sm:leading-relaxed">{form.description}</p>}
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[0.8125rem] text-ink-muted sm:gap-x-5 sm:pt-1 sm:text-[0.875rem]">
        {facts.map(([Icon, text], i) => (
          <li key={i} className="inline-flex items-center gap-1.5 nums">
            <Icon className="h-4 w-4 shrink-0" aria-hidden /> {text}
          </li>
        ))}
      </ul>
    </header>
  );
};

/**
 * Every question at a glance, as members prefer for a form they fill in once.
 * The name sits on the form's own colour; under it, one plain white sheet for
 * each section, short questions side by side on wider screens. Questions
 * appear and vanish with their conditions. A wrong answer says so when the
 * person leaves it; an empty one only on Send, which goes to the first.
 *
 * Radii: sheets 16px; answer boxes 6 to 12px.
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
  /** The builder's preview shows conditional questions too. */
  everything?: boolean;
}> = ({ form, answers, prefilled, onChange, onSubmit, onClear, sending, serverProblems, onProgress, who, everything = false }) => {
  const fields = useMemo(() => (everything ? form.fields : visibleFields(form, answers)), [form, answers, everything]);
  const sheets = useMemo(() => sheetsOf(fields), [fields]);
  const [problems, setProblems] = useState<Record<string, string>>({});

  useEffect(() => setProblems(serverProblems), [serverProblems]);

  const questions = answerable(fields);
  const done = questions.filter((f) => isAnswered(answers[f.id])).length;
  useEffect(() => onProgress(questions.length ? done / questions.length : 0), [done, questions.length, onProgress]);

  const setProblem = (id: string, problem: string | null) =>
    setProblems(({ [id]: _old, ...rest }) => (problem ? { ...rest, [id]: problem } : rest));

  const wrong = fields.filter((f) => problems[f.id]).length;
  const send = () => {
    const p = problemsIn(form, answers);
    setProblems(p);
    const first = fields.find((f) => p[f.id]);
    if (!first) return onSubmit();
    const block = document.getElementById(`q-${first.id}`);
    block?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    block?.querySelector<HTMLElement>('input, textarea, select, button')?.focus({ preventScroll: true });
  };

  // Enter in a one-line answer goes to the next one, as the "Next" key on a
  // phone's keyboard promises, instead of sending a half-filled form.
  const onEnter = (e: React.KeyboardEvent<HTMLFormElement>) => {
    const at = e.target as HTMLElement;
    if (e.key !== 'Enter' || e.nativeEvent.isComposing || at.tagName !== 'INPUT') return;
    e.preventDefault();
    const stops = [...e.currentTarget.querySelectorAll<HTMLElement>('input, textarea, select, [role=radio], [role=checkbox], button[type=submit]')];
    stops[stops.indexOf(at) + 1]?.focus();
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        send();
      }}
      onKeyDown={onEnter}
      className="space-y-3 sm:space-y-4"
      noValidate
    >
      <FormTop form={form} count={questions.length} who={who} />

      {sheets.map((sheet) => {
        const halves = sideBySide(sheet.items);
        const titleId = sheet.section ? `${sheet.section.id}-label` : undefined;
        return (
          <section key={sheet.key} id={sheet.section ? `q-${sheet.section.id}` : undefined} aria-labelledby={titleId} className="rounded-[16px] bg-surface-raised p-4 shadow-[0_1px_2px_rgb(28_19_12/0.08)] sm:p-7">
            {sheet.section && (
              <div className={sheet.items.length ? 'mb-4 sm:mb-5' : undefined}>
                <h2 id={titleId} className="kz-serif text-[1.375rem] leading-tight text-ink sm:text-[1.5rem]">{sheet.section.label}</h2>
                {sheet.section.help && <p className="mt-1 whitespace-pre-line text-[0.9375rem] text-ink-muted">{sheet.section.help}</p>}
              </div>
            )}
            {/* Said once a sheet, unless the section's own words already do. */}
            {!sheet.section?.help && sheet.items.some((f) => prefilled.has(f.id)) && (
              <p className="-mt-3 mb-5 flex items-center gap-1.5 text-[0.875rem] text-ink-muted first:mt-0">
                <Sparkles className="h-4 w-4 shrink-0" aria-hidden /> Some answers are from your profile. Check they are right.
              </p>
            )}
            <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2 sm:gap-y-6">
              {sheet.items.map((f) => (
                <Question
                  key={f.id}
                  field={f}
                  value={answers[f.id]}
                  problem={problems[f.id]}
                  half={halves.has(f.id)}
                  onChange={(v: AnswerValue) => {
                    setProblem(f.id, null);
                    onChange(f.id, v);
                  }}
                  onLeave={() => isAnswered(answers[f.id]) && setProblem(f.id, problemWith(f, normalise(f, answers[f.id])))}
                />
              ))}
            </div>
          </section>
        );
      })}

      <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
        <FormButton type="submit" variant="brand" disabled={sending} trailing={sending ? undefined : ArrowRight} className="sm:min-w-[9rem]">
          {sending ? 'Sending…' : 'Send'}
        </FormButton>
        <div className="flex items-center justify-between gap-3 text-[0.875rem] text-ink-muted">
          <span className="nums" aria-live="polite">
            {wrong ? <span className="font-semibold text-accent">{wrong} to look at again</span> : `${done} of ${questions.length} answered`}
          </span>
          {done > 0 && (
            <FormButton variant="quiet" size="md" icon={RotateCcw} onClick={onClear}>
              Clear form
            </FormButton>
          )}
        </div>
      </div>
    </form>
  );
};

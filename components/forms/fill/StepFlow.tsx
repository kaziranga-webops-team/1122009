'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ChevronDown, ChevronUp } from 'lucide-react';
import type { Answers, FormDoc } from '@/lib/forms/types';
import { isLayout, normalise, problemWith, visibleFields } from '@/lib/forms/logic';
import { PrimaryButton } from './Screens';
import { StepQuestion } from './StepQuestion';

const ARROW = 'grid h-11 w-11 place-items-center text-ink transition-colors hover:bg-surface-sunken disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand';

/**
 * One question at a time (Typeform's way): the question in the middle of the
 * screen, big; Enter or OK to go on; single-tap answers move on by
 * themselves; a small pair of arrows goes back and forth. Questions that do
 * not apply (conditions) are skipped. The last one says "Send".
 */
export const StepFlow: React.FC<{
  form: FormDoc;
  answers: Answers;
  prefilled: Set<string>;
  onChange: (id: string, v: Answers[string]) => void;
  onSubmit: () => void;
  sending: boolean;
  serverProblems: Record<string, string>;
  onProgress: (fraction: number) => void;
}> = ({ form, answers, prefilled, onChange, onSubmit, sending, serverProblems, onProgress }) => {
  const reduce = useReducedMotion();
  const fields = useMemo(() => visibleFields(form, answers), [form, answers]);
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState(1);
  const [problem, setProblem] = useState<string | null>(null);
  // Single-tap answers move on a moment after they are picked; by then the
  // answer is saved, so the check reads the latest answers, not the ones
  // from when the tap happened.
  const latest = useRef(answers);
  latest.current = answers;

  const i = Math.min(index, fields.length - 1);
  const field = fields[i];
  const last = i === fields.length - 1;

  useEffect(() => onProgress(fields.length ? i / fields.length : 0), [i, fields.length, onProgress]);

  // A problem the server found jumps back to that question.
  useEffect(() => {
    const first = fields.findIndex((f) => serverProblems[f.id]);
    if (first >= 0) {
      setIndex(first);
      setProblem(serverProblems[fields[first].id]);
    }
  }, [serverProblems, fields]);

  const next = useCallback(() => {
    if (!field) return;
    const p = problemWith(field, normalise(field, latest.current[field.id]));
    if (p) {
      setProblem(p);
      return;
    }
    setProblem(null);
    if (last) onSubmit();
    else {
      setDir(1);
      setIndex(i + 1);
    }
  }, [field, last, onSubmit, i]);

  const back = () => {
    if (i === 0) return;
    setProblem(null);
    setDir(-1);
    setIndex(i - 1);
  };

  // Enter goes on (Shift+Enter is a new line in a paragraph).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
      const t = e.target as HTMLElement;
      if (t.tagName === 'BUTTON' || t.tagName === 'A') return;
      e.preventDefault();
      next();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next]);

  if (!field) return null;
  const number = fields.slice(0, i + 1).filter((f) => !isLayout(f.type)).length;
  const total = fields.filter((f) => !isLayout(f.type)).length;

  return (
    <div className="relative">
      <AnimatePresence mode="wait" initial={false} custom={dir}>
        <motion.section
          key={field.id}
          custom={dir}
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: dir * 28 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: dir * -28 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
          aria-labelledby={`${field.id}-label`}
          className="space-y-6"
        >
          <StepQuestion
            field={field}
            number={number}
            value={answers[field.id]}
            problem={problem}
            prefilled={prefilled.has(field.id)}
            active
            onChange={(v) => {
              setProblem(null);
              onChange(field.id, v);
            }}
            onAdvance={last ? undefined : next}
          />

          <div className="sm:pl-9">
            <PrimaryButton onClick={next} disabled={sending} trailing={sending ? undefined : ArrowRight}>
              {last ? (sending ? 'Sending…' : 'Send') : isLayout(field.type) ? 'Continue' : 'OK'}
            </PrimaryButton>
          </div>
        </motion.section>
      </AnimatePresence>

      {/* Where you are, and back and forth, in thumb reach. */}
      <div className="fixed bottom-[calc(env(safe-area-inset-bottom)+1rem)] right-4 z-20 flex items-center gap-3 sm:right-6">
        {!isLayout(field.type) && <span className="text-[0.875rem] font-semibold text-ink-muted nums">{number} of {total}</span>}
        <div className="flex overflow-hidden rounded-[8px] border border-hairline-strong bg-surface-raised">
          <button type="button" onClick={back} disabled={i === 0} aria-label="Previous question" className={ARROW}>
            <ChevronUp className="h-5 w-5" aria-hidden />
          </button>
          <button type="button" onClick={next} disabled={sending} aria-label={last ? 'Send' : 'Next question'} className={`${ARROW} border-l border-hairline`}>
            <ChevronDown className="h-5 w-5" aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );
};

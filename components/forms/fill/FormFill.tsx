'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Eye, Pencil } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { FormProblems, openForm, submitResponse, type OpenedForm } from '@/lib/forms/client';
import { formColour } from '@/lib/forms/colours';
import { cn } from '@/lib/core/utils';
import { useFormAnswers } from './useFormAnswers';
import { GoogleFormScreen, IntroScreen, MessageScreen, ThankYouScreen } from './Screens';
import { StepFlow } from './StepFlow';
import { PageFlow } from './PageFlow';

type Stage = 'intro' | 'filling' | 'done';

const STATE_COPY: Record<string, { title: string; body: string }> = {
  closed: { title: 'This form has closed', body: 'It is not taking responses any more. If you think that is a mistake, message the organisers.' },
  'past-deadline': { title: 'The deadline has passed', body: 'This form stopped taking responses at its closing time.' },
  full: { title: 'This one is full', body: 'It has all the responses it can take. Keep an eye on the portal for the next one.' },
  answered: { title: 'You are already in', body: 'You have filled this in before, and one response each is all it takes. Thank you.' },
};

/**
 * The page members fill a form on: the colour its organiser chose, Yatra One
 * titles, nothing else on screen, a thin progress line at the top. Opens on
 * a short intro, then the questions one at a time or all on one page, then a
 * thank-you screen. Organisers see a strip to edit it or see responses.
 */
export const FormFill: React.FC<{ formId: string }> = ({ formId }) => {
  const { user, loading: authLoading } = useAuth();
  const [opened, setOpened] = useState<OpenedForm | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [stage, setStage] = useState<Stage>('intro');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [serverProblems, setServerProblems] = useState<Record<string, string>>({});
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (authLoading) return;
    openForm(formId)
      .then(setOpened)
      .catch((e: Error) => setError(e.message));
  }, [formId, authLoading, user?.uid]);

  const form = opened?.form ?? null;
  // A form that points to a Google Form: straight there, once it is open.
  // `replace`, so the back button returns to where the person came from.
  const google = form?.settings.googleForm ?? null;
  const goingToGoogle = google && opened?.availability === 'open' ? google : null;
  useEffect(() => {
    if (goingToGoogle) window.location.replace(goingToGoogle);
  }, [goingToGoogle]);

  const { answers, set, clear, reset, restored, prefilled } = useFormAnswers(form, user);
  const onProgress = useCallback((f: number) => setProgress(f), []);

  const send = async () => {
    if (!form) return;
    setSending(true);
    setSendError(null);
    try {
      await submitResponse(form.id, answers);
      clear();
      setProgress(1);
      setStage('done');
    } catch (e) {
      if (e instanceof FormProblems) setServerProblems(e.problems);
      else setSendError((e as Error).message);
    } finally {
      setSending(false);
    }
  };

  // Everything below the progress line.
  let body: React.ReactNode;
  if (error) body = <MessageScreen title="We could not open this form" body={error} />;
  else if (!opened || !form) body = <div className="h-40 animate-pulse rounded-[16px] bg-surface-sunken" aria-label="Loading the form" />;
  else if (stage === 'done') body = <ThankYouScreen form={form} />;
  else if (google && (goingToGoogle || opened.availability === 'draft')) body = <GoogleFormScreen link={google} going={Boolean(goingToGoogle)} />;
  else if (!google && opened.alreadyAnswered) body = <MessageScreen {...STATE_COPY.answered} />;
  else if (opened.availability !== 'open' && opened.availability !== 'draft') body = <MessageScreen {...STATE_COPY[opened.availability]} />;
  else if (stage === 'intro' && form.settings.layout === 'steps')
    body = <IntroScreen form={form} needsSignIn={form.settings.requireSignIn && !user} restored={restored} onStart={() => setStage('filling')} />;
  else if (form.settings.requireSignIn && !user)
    body = <IntroScreen form={form} needsSignIn restored={false} onStart={() => {}} />;
  else {
    const shared = { form, answers, prefilled, onChange: set, onSubmit: send, sending, serverProblems, onProgress };
    body = (
      <>
        {form.settings.layout === 'page' ? (
          <PageFlow {...shared} onClear={reset} who={user ? { name: user.name, email: user.email } : null} />
        ) : (
          <StepFlow {...shared} />
        )}
        {sendError && (
          <p role="alert" className="mt-6 rounded-[12px] border border-accent/30 bg-accent/10 p-3 text-[0.9375rem] text-accent">
            {sendError} Your answers are saved in this browser, so you can try again.
          </p>
        )}
      </>
    );
  }

  const centred = form?.settings.layout !== 'page' || stage === 'done' || !opened || Boolean(google);

  // On a phone a question sits near the top, so the keyboard does not cover its answer.
  const atQuestion = stage === 'filling' && form?.settings.layout === 'steps';

  return (
    <div data-form-colour={formColour(form?.settings.colour)} className="min-h-dvh bg-surface text-ink transition-colors duration-300">
      {/* A thin line that fills as you go. */}
      <div className="fixed inset-x-0 top-0 z-30 h-1 bg-hairline" aria-hidden>
        <div className="h-full bg-brand transition-[width] duration-300 ease-out motion-reduce:transition-none" style={{ width: `${Math.round(progress * 100)}%` }} />
      </div>

      <header className="mx-auto flex h-14 max-w-2xl items-center justify-between px-4 sm:h-16 sm:px-8">
        <Link href="/" className="inline-flex items-center gap-2 text-[0.9375rem] text-ink">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/kaziranga-logo.webp" alt="" className="h-8 w-8 rounded-full ring-1 ring-hairline-strong" />
          <span className="kz-serif">Kaziranga House</span>
        </Link>
        {opened?.manager && form && (
          <span className="flex items-center gap-1">
            {form.status === 'DRAFT' && (
              <span className="mr-1 inline-flex items-center gap-1 rounded-[6px] bg-signal-warn/15 px-2 py-1 text-[0.75rem] font-semibold text-signal-warn">
                <Eye className="h-3.5 w-3.5" aria-hidden /> Preview
              </span>
            )}
            <Link href={`/admin/forms/${form.id}`} className="inline-flex h-10 items-center gap-1.5 rounded-[8px] px-3 text-[0.875rem] font-semibold text-brand hover:bg-surface-tint">
              <Pencil className="h-4 w-4" aria-hidden /> Edit
            </Link>
          </span>
        )}
      </header>

      <main className={cn('mx-auto max-w-2xl pb-24 sm:px-8', centred ? 'flex min-h-[calc(100dvh-8rem)] items-center px-4' : 'px-3', atQuestion && 'max-sm:items-start max-sm:pt-8')}>
        <div className="w-full">{body}</div>
      </main>
    </div>
  );
};

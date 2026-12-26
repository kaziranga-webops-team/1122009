'use client';

import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { FormButton, FormButtonLink } from '@/components/forms/ui/FormButton';
import { ArrowRight, Clock, CornerDownLeft, ListChecks, LogIn } from 'lucide-react';
import type { FormDoc } from '@/lib/forms/types';
import { answerable } from '@/lib/forms/logic';
import { cn } from '@/lib/core/utils';

/** The title type of the website (Yatra One), so a form reads as the house's own page. */
export const FORM_TITLE = 'kz-serif text-ink leading-[1.1]';

/**
 * The main action of a step: the form button in the form's colour, with "or press Enter"
 * as quiet words beside it on wider screens (one-at-a-time mode only; it is
 * a hint, not a second button).
 */
export const PrimaryButton: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & { hint?: boolean; trailing?: React.ElementType }> = ({ children, hint = true, trailing, className, ...rest }) => (
  <span className="flex items-center gap-4 sm:inline-flex">
    <FormButton variant="brand" {...rest} trailing={trailing} className={cn('max-sm:flex-1', className)}>
      {children}
    </FormButton>
    {hint && (
      <span className="hidden items-center gap-1 text-[0.8125rem] text-ink-faint sm:inline-flex">
        or press Enter <CornerDownLeft className="h-3.5 w-3.5" aria-hidden />
      </span>
    )}
  </span>
);

const dateFmt = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

/** The first screen: what this is, how long it takes, and one way in. */
export const IntroScreen: React.FC<{ form: FormDoc; needsSignIn: boolean; onStart: () => void; restored: boolean; preview?: boolean }> = ({ form, needsSignIn, onStart, restored, preview = false }) => {
  // Questions everyone is asked (ones behind a condition may not appear).
  const count = answerable(form.fields).filter((f) => !f.showIf).length;
  const minutes = Math.max(1, Math.round((count * 15) / 60));
  return (
    <div className="space-y-6">
      <h1 className={`${FORM_TITLE} text-[2rem] sm:text-[3rem]`}>{form.title}</h1>
      {form.description && <p className="max-w-xl whitespace-pre-line text-[1.125rem] leading-relaxed text-ink">{form.description}</p>}
      <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[0.9375rem] text-ink-muted">
        <li className="inline-flex items-center gap-1.5">
          <ListChecks className="h-4 w-4" aria-hidden /> {count} question{count === 1 ? '' : 's'}
        </li>
        <li className="inline-flex items-center gap-1.5">
          <Clock className="h-4 w-4" aria-hidden /> About {minutes} minute{minutes === 1 ? '' : 's'}
        </li>
        {form.settings.closesAt && <li className="nums">Closes {dateFmt.format(new Date(form.settings.closesAt))}</li>}
      </ul>
      {needsSignIn ? (
        <div className="space-y-3">
          <FormButtonLink href={`/login?redirect=${encodeURIComponent(`/f/${form.id}`)}`} variant="brand" icon={LogIn}>
            Sign in to fill this in
          </FormButtonLink>
          <p className="text-[0.875rem] text-ink-muted">Use your IITM student account. Your name and email fill in by themselves.</p>
        </div>
      ) : (
        <div className="space-y-3">
          <PrimaryButton onClick={onStart} autoFocus={!preview} trailing={ArrowRight}>
            {restored ? 'Pick up where you left off' : 'Start'}
          </PrimaryButton>
          {restored && <p className="text-[0.875rem] text-ink-muted">We kept your answers from last time.</p>}
        </div>
      )}
    </div>
  );
};

/** The end, made to feel like one (peak-end rule): a drawn check, the organiser's words, the next step. */
export const ThankYouScreen: React.FC<{ form: FormDoc }> = ({ form }) => {
  const reduce = useReducedMotion();
  const { thankYouTitle, thankYouMessage, thankYouLink } = form.settings;
  return (
    <div className="space-y-6 text-center sm:text-left">
      <svg viewBox="0 0 64 64" className="mx-auto h-20 w-20 sm:mx-0" aria-hidden>
        <motion.circle cx="32" cy="32" r="29" fill="none" stroke="rgb(var(--brand))" strokeWidth="3" initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.45, ease: 'easeOut' }} />
        <motion.path d="M20 33 l8 8 l16 -18" fill="none" stroke="rgb(var(--brand))" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.3, delay: reduce ? 0 : 0.35, ease: 'easeOut' }} />
      </svg>
      <h1 className={`${FORM_TITLE} text-[2.25rem] sm:text-[2.75rem]`}>{thankYouTitle}</h1>
      <p className="mx-auto max-w-lg whitespace-pre-line text-[1.125rem] leading-relaxed text-ink-muted sm:mx-0">{thankYouMessage}</p>
      <div className="flex flex-wrap justify-center gap-3 sm:justify-start">
        {thankYouLink && (
          <FormButtonLink href={thankYouLink.url} variant="brand" external trailing={ArrowRight}>
            {thankYouLink.label}
          </FormButtonLink>
        )}
        <FormButtonLink href="/dashboard" variant={thankYouLink ? 'outline' : 'brand'}>
          Go to the portal
        </FormButtonLink>
      </div>
    </div>
  );
};

/** On the way to a Google Form (the button is there if the browser holds the jump back), or an organiser's look at it before it opens. */
export const GoogleFormScreen: React.FC<{ link: string; going: boolean }> = ({ link, going }) => (
  <div className="space-y-4">
    <h1 className={`${FORM_TITLE} text-[2rem] sm:text-[2.5rem]`}>{going ? 'Taking you to the form' : 'This opens a Google Form'}</h1>
    <p className="max-w-lg text-[1.0625rem] leading-relaxed text-ink-muted">
      {going ? 'It opens in Google Forms. If nothing happens, use the button.' : 'Once you publish it, people who open this link go straight there.'}
    </p>
    <FormButtonLink href={link} variant="brand" external={!going} trailing={ArrowRight}>
      Open the form
    </FormButtonLink>
  </div>
);

/** Closed, full, past the deadline, already answered, or not found: say so plainly, and what to do next. */
export const MessageScreen: React.FC<{ title: string; body: string }> = ({ title, body }) => (
  <div className="space-y-4">
    <h1 className={`${FORM_TITLE} text-[2rem] sm:text-[2.5rem]`}>{title}</h1>
    <p className="max-w-lg text-[1.0625rem] leading-relaxed text-ink-muted">{body}</p>
    <FormButtonLink href="/dashboard/events" variant="outline" trailing={ArrowRight}>
      See what else is on
    </FormButtonLink>
  </div>
);

'use client';

import React, { useState } from 'react';
import { ClipboardList, ExternalLink, FilePlus2, Loader2, MessageSquareHeart, PartyPopper, Trophy, UserRound } from 'lucide-react';
import { FORM_TEMPLATES } from '@/lib/forms/templates';
import { cn } from '@/lib/core/utils';
import { AddGoogleForm } from './AddGoogleForm';

const LOOK: Record<string, [React.ElementType, string]> = {
  blank: [FilePlus2, 'bg-surface-tint text-ink'],
  registration: [ClipboardList, 'bg-signal-live/12 text-signal-live'],
  member: [UserRound, 'bg-signal-info/12 text-signal-info'],
  rsvp: [PartyPopper, 'bg-signal-danger/10 text-signal-danger'],
  feedback: [MessageSquareHeart, 'bg-signal-warn/15 text-signal-warn'],
  submission: [Trophy, 'bg-signal-info/12 text-signal-info'],
};

const TILE =
  'kz-focus flex h-full min-h-14 w-full items-center gap-3 rounded-[12px] border border-hairline bg-surface-raised p-2.5 text-left transition-colors hover:border-hairline-strong hover:bg-surface-overlay disabled:opacity-60 sm:p-3';

/** Ways to start a form: a blank one, one of the house's usual jobs with its questions ready, or a Google Form's link. */
export const StartForm: React.FC<{ making: string | null; onStart: (templateId: string) => void }> = ({ making, onStart }) => {
  const [google, setGoogle] = useState(false);
  return (
    <section aria-labelledby="start-new" className="space-y-3">
      <h2 id="start-new" className="font-display text-[1.0625rem] font-bold text-ink">Start a new form</h2>
      <ul className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
        {FORM_TEMPLATES.map((t) => {
          const [Icon, tint] = LOOK[t.id] ?? LOOK.blank;
          return (
            <li key={t.id}>
              <button type="button" disabled={Boolean(making)} onClick={() => onStart(t.id)} className={TILE}>
                <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-[8px]', tint)}>
                  {making === t.id ? <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden /> : <Icon className="h-4 w-4" aria-hidden />}
                </span>
                <span className="min-w-0">
                  <span className="block text-[0.875rem] font-semibold leading-tight text-ink">{t.id === 'blank' ? 'Blank form' : t.title}</span>
                  <span className="mt-0.5 hidden text-[0.8125rem] leading-snug text-ink-muted sm:block">{t.blurb}</span>
                </span>
              </button>
            </li>
          );
        })}
        <li className="col-span-2">
          <button type="button" aria-expanded={google} onClick={() => setGoogle((v) => !v)} className={cn(TILE, google && 'border-ink/50 bg-surface-overlay')}>
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[8px] bg-surface-tint text-ink">
              <ExternalLink className="h-4 w-4" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block text-[0.875rem] font-semibold leading-tight text-ink">Add a Google Form</span>
              <span className="mt-0.5 hidden text-[0.8125rem] leading-snug text-ink-muted sm:block">One you already have, by its link</span>
            </span>
          </button>
        </li>
      </ul>
      {google && <AddGoogleForm />}
    </section>
  );
};

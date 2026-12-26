'use client';

import { useId, useState } from 'react';
import { ExternalLink, FileText, Ticket } from 'lucide-react';
import { NOT_A_FORM } from '@/components/forms/builder/GoogleFormLink';
import { googleFormLink } from '@/lib/forms/google';
import { cn } from '@/lib/core/utils';
import type { EventFormState } from './useEventFormState';

const CHOICES = [
  { google: false, icon: Ticket, title: 'Our form', line: 'People register here and get a ticket. Seats are counted for you.' },
  { google: true, icon: FileText, title: 'A Google Form', line: 'Register opens your Google Form. The answers stay in Google.' },
] as const;

/**
 * Where people register: our own form (the default), or a Google Form the
 * organiser already has. Our form's settings are kept while a Google Form is
 * used, so an event can go back at any time.
 */
export function RegisterWithSection({ form, registered }: { form: EventFormState; registered: number }) {
  const { useGoogleForm, setUseGoogleForm, googleFormText, setGoogleFormText } = form;
  const id = useId();
  const [checked, setChecked] = useState(false);
  const link = googleFormLink(googleFormText);
  const wrong = checked && Boolean(googleFormText.trim()) && !link;

  return (
    <div id="ef-register" className="scroll-mt-32 space-y-4 border-t border-hairline pt-4">
      <h3 className="ed-subhead text-ink" id={`${id}-title`}>How people register</h3>
      <div role="radiogroup" aria-labelledby={`${id}-title`} className="grid gap-3 sm:grid-cols-2">
        {CHOICES.map(({ google, icon: Icon, title, line }) => {
          const on = useGoogleForm === google;
          return (
            <button
              key={title}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setUseGoogleForm(google)}
              className={cn(
                'kz-focus flex items-start gap-3 rounded-[12px] border p-3.5 text-left transition-colors',
                on ? 'border-brand bg-brand/10' : 'border-hairline-strong hover:bg-surface-sunken'
              )}
            >
              <Icon className={cn('mt-0.5 h-5 w-5 shrink-0', on ? 'text-brand' : 'text-ink-faint')} aria-hidden />
              <span>
                <span className="block text-[0.9375rem] font-semibold text-ink">{title}</span>
                <span className="block text-[0.8125rem] leading-snug text-ink-muted">{line}</span>
              </span>
            </button>
          );
        })}
      </div>

      {useGoogleForm && (
        <div className="space-y-2">
          <label htmlFor={`${id}-link`} className="block text-caption font-bold text-ink">
            Google Form link <span className="text-signal-danger">*</span>
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id={`${id}-link`}
              value={googleFormText}
              onChange={(e) => { setGoogleFormText(e.target.value); setChecked(false); }}
              onBlur={() => setChecked(true)}
              inputMode="url"
              placeholder="https://forms.gle/..."
              aria-invalid={wrong}
              aria-describedby={`${id}-note`}
              className="ed-field min-w-0 flex-1"
            />
            {link && (
              <a href={link} target="_blank" rel="noopener noreferrer" className="kz-focus inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-[8px] border border-hairline-strong px-4 text-[0.875rem] font-semibold text-ink hover:bg-surface-sunken">
                <ExternalLink className="h-4 w-4" aria-hidden /> Try it
              </a>
            )}
          </div>
          <p id={`${id}-note`} role={wrong ? 'alert' : undefined} className={cn('text-[0.8125rem] leading-snug', wrong ? 'text-signal-danger' : 'text-ink-muted')}>
            {wrong ? NOT_A_FORM : 'People who register there get no ticket here, and are not counted in Registrations or the leaderboard. Ask for team names, entries and anything else in the Google Form.'}
          </p>
          {registered > 0 && (
            <p className="text-[0.8125rem] text-ink-muted">
              {registered === 1 ? 'The 1 person' : `The ${registered} people`} already registered here {registered === 1 ? 'stays' : 'stay'} registered.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

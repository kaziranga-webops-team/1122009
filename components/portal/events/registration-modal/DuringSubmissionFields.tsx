'use client';

import type { EventItem } from '@/types/portal';
import { UrlInput } from '@/components/portal/ui/UrlInput';
import { FieldLabel } from './fields';
import type { RegistrationFormState } from './types';

interface DuringSubmissionFieldsProps {
  form: RegistrationFormState;
  event: EventItem;
}

/** Entries the event asks for at registration: a link or a written answer each. */
export function DuringSubmissionFields({ form, event }: DuringSubmissionFieldsProps) {
  const { submissionAnswers, setSubmissionAnswers, duringSubmissionReqs } = form;
  const note = event.duringSubmissionInstructions || event.submissionInstructions;

  return (
    <div className="space-y-5 border-t border-hairline pt-5">
      <div>
        <h4 className="font-display text-[1.125rem] font-bold leading-tight text-ink">Your entry</h4>
        {note && <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-ink-muted">{note}</p>}
      </div>

      {duringSubmissionReqs.map((req) => {
        const id = `entry_${req.id}`;
        const required = req.required !== false;
        const set = (value: string) => setSubmissionAnswers({ ...submissionAnswers, [req.id]: value });
        return (
          <div key={req.id}>
            <FieldLabel htmlFor={id} required={required}>
              {req.label}
            </FieldLabel>
            {req.type === 'TEXT' ? (
              <textarea
                id={id}
                rows={3}
                required={required}
                value={submissionAnswers[req.id] || ''}
                onChange={(e) => set(e.target.value)}
                className="ed-field ed-field--roomy"
                placeholder="Your answer"
              />
            ) : (
              <UrlInput
                id={id}
                required={required}
                value={submissionAnswers[req.id] || ''}
                onChange={set}
                placeholder="https://..."
                className="ed-field--roomy"
                errorMessage="Please enter a valid web link (e.g. https://drive.google.com/...)"
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

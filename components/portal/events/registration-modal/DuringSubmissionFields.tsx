'use client';

import React from 'react';
import type { EventItem } from '@/types/portal';
import { UrlInput } from '@/components/portal/ui/UrlInput';
import { Info } from 'lucide-react';
import type { RegistrationFormState } from './types';

interface DuringSubmissionFieldsProps {
  form: RegistrationFormState;
  event: EventItem;
}

/** Entries the event asks for at registration: a link or a written answer each. */
export function DuringSubmissionFields({ form, event }: DuringSubmissionFieldsProps) {
  const { submissionAnswers, setSubmissionAnswers, duringSubmissionReqs } = form;

  return (
    <div className="space-y-4 pt-4 border-t border-hairline">
      {(event.duringSubmissionInstructions || event.submissionInstructions) && (
        <div className="p-2.5 rounded-xl bg-surface-sunken border border-hairline text-caption text-ink-muted leading-relaxed flex items-start gap-2">
          <Info className="w-3.5 h-3.5 text-ink-faint shrink-0 mt-0.5" />
          <span>{event.duringSubmissionInstructions || event.submissionInstructions}</span>
        </div>
      )}

      {duringSubmissionReqs.map((req) => (
        <div key={req.id} className="space-y-1">
          <label className="block text-caption font-bold text-ink">
            {req.label} {req.required !== false && <span className="text-signal-danger">*</span>}
          </label>
          {req.type === 'TEXT' ? (
            <textarea
              rows={3}
              required={req.required !== false}
              value={submissionAnswers[req.id] || ''}
              onChange={(e) => setSubmissionAnswers({ ...submissionAnswers, [req.id]: e.target.value })}
              className="ed-field text-caption"
              placeholder="Your answer or submission details"
            />
          ) : (
            <UrlInput
              required={req.required !== false}
              value={submissionAnswers[req.id] || ''}
              onChange={(val) => setSubmissionAnswers({ ...submissionAnswers, [req.id]: val })}
              placeholder="https://..."
              className="text-caption"
              errorMessage="Please enter a valid web link (e.g. https://drive.google.com/...)"
            />
          )}
        </div>
      ))}
    </div>
  );
}

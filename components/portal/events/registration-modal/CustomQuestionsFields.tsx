'use client';

import React from 'react';
import type { EventCustomQuestion } from '@/types/portal';
import type { RegistrationFormState } from './types';

interface CustomQuestionsFieldsProps {
  form: RegistrationFormState;
  questions: EventCustomQuestion[];
}

/** The organiser's own questions: short or long text, one choice or several. */
export function CustomQuestionsFields({ form, questions }: CustomQuestionsFieldsProps) {
  const { customAnswers, setCustomAnswers } = form;

  return (
    <div className="space-y-4 pt-4 border-t border-hairline">
      {questions.map((q) => (
        <div key={q.id} className="space-y-1.5">
          <label className="block text-caption font-bold text-ink">
            {q.question} {q.required && <span className="text-signal-danger">*</span>}
          </label>

          {q.type === 'text' && (
            <input
              type="text"
              required={q.required}
              value={customAnswers[q.id] || ''}
              onChange={(e) => setCustomAnswers({ ...customAnswers, [q.id]: e.target.value })}
              placeholder="Your answer"
              className="ed-field text-caption"
            />
          )}

          {q.type === 'textarea' && (
            <textarea
              rows={2}
              required={q.required}
              value={customAnswers[q.id] || ''}
              onChange={(e) => setCustomAnswers({ ...customAnswers, [q.id]: e.target.value })}
              placeholder="Your answer"
              className="ed-field text-caption"
            />
          )}

          {q.type === 'radio' && (
            <div className="space-y-1">
              {q.options?.map((opt, i) => (
                <label key={i} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name={`custom_q_${q.id}`}
                    required={q.required}
                    checked={customAnswers[q.id] === opt}
                    onChange={(e) => setCustomAnswers({ ...customAnswers, [q.id]: opt })}
                    className="text-ink-muted focus:ring-accent/30"
                  />
                  <span className="text-caption text-ink">{opt}</span>
                </label>
              ))}
            </div>
          )}

          {q.type === 'checkbox' && (
            <div className="space-y-1">
              {q.options?.map((opt, i) => {
                const currentList = customAnswers[q.id] || [];
                return (
                  <label key={i} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={currentList.includes(opt)}
                      onChange={(e) => {
                        const val = e.target.checked;
                        const newList = val 
                          ? [...currentList, opt] 
                          : currentList.filter((item: string) => item !== opt);
                        setCustomAnswers({ ...customAnswers, [q.id]: newList });
                      }}
                      className="rounded text-ink-muted focus:ring-accent/30"
                    />
                    <span className="text-caption text-ink">{opt}</span>
                  </label>
                );
              })}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

'use client';

import type { EventCustomQuestion } from '@/types/portal';
import { ChoiceGroup, ChoiceRow, FieldLabel } from './fields';
import type { RegistrationFormState } from './types';

interface CustomQuestionsFieldsProps {
  form: RegistrationFormState;
  questions: EventCustomQuestion[];
}

/** The organiser's own questions: short or long text, one choice or several. */
export function CustomQuestionsFields({ form, questions }: CustomQuestionsFieldsProps) {
  const { customAnswers, setCustomAnswers } = form;
  const answer = (id: string, value: unknown) => setCustomAnswers({ ...customAnswers, [id]: value });

  return (
    <div className="space-y-5 border-t border-hairline pt-5">
      {questions.map((q) => {
        const id = `custom_q_${q.id}`;
        if (q.type === 'radio') {
          return (
            <ChoiceGroup key={q.id} legend={q.question} required={q.required} className="space-y-2">
              {q.options?.map((opt) => (
                <ChoiceRow key={opt} type="radio" name={id} required={q.required} checked={customAnswers[q.id] === opt} onChange={() => answer(q.id, opt)}>
                  {opt}
                </ChoiceRow>
              ))}
            </ChoiceGroup>
          );
        }
        if (q.type === 'checkbox') {
          const picked: string[] = customAnswers[q.id] || [];
          return (
            <ChoiceGroup key={q.id} legend={q.question} required={q.required} className="space-y-2">
              {q.options?.map((opt) => (
                <ChoiceRow key={opt} type="checkbox" checked={picked.includes(opt)} onChange={(on) => answer(q.id, on ? [...picked, opt] : picked.filter((p) => p !== opt))}>
                  {opt}
                </ChoiceRow>
              ))}
            </ChoiceGroup>
          );
        }
        const field = {
          id,
          required: q.required,
          value: customAnswers[q.id] || '',
          onChange: (e: { target: { value: string } }) => answer(q.id, e.target.value),
          placeholder: 'Your answer',
          className: 'ed-field ed-field--roomy',
        };
        return (
          <div key={q.id}>
            <FieldLabel htmlFor={id} required={q.required}>
              {q.question}
            </FieldLabel>
            {q.type === 'textarea' ? <textarea rows={3} {...field} /> : <input type="text" {...field} />}
          </div>
        );
      })}
    </div>
  );
}

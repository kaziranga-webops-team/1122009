'use client';

import { Card } from '@/components/portal/ui/Card';

// The extra registration questions, shown as disabled inputs.
export function PreviewQuestions({ questions }: { questions: any[] }) {
  return (
    <Card className="p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="ed-subhead text-ink">
          Questions ({questions.length})
        </h3>
        <span className="text-caption text-ink-faint italic">Preview Mode</span>
      </div>

      <div className="space-y-3.5">
        {questions.map((q: any, qIdx: number) => (
          <div
            key={q.id || qIdx}
            className="p-3.5 rounded-xl bg-surface-raised border border-hairline/80 space-y-2"
          >
            <label className="block text-caption font-bold text-ink">
              {qIdx + 1}. {q.question}{' '}
              {q.required && <span className="text-signal-danger">*</span>}
            </label>

            {q.type === 'text' && (
              <input
                type="text"
                disabled
                placeholder="Student answer text..."
                className="ed-field text-caption py-1.5 opacity-80 cursor-not-allowed"
              />
            )}

            {q.type === 'textarea' && (
              <textarea
                disabled
                rows={2}
                placeholder="Student paragraph response..."
                className="ed-field text-caption py-1.5 opacity-80 cursor-not-allowed resize-none"
              />
            )}

            {q.type === 'radio' && (
              <div className="space-y-1.5 pl-1">
                {(q.options || []).map((opt: string, optIdx: number) => (
                  <label
                    key={optIdx}
                    className="flex items-center gap-2 text-caption text-ink"
                  >
                    <input
                      type="radio"
                      disabled
                      name={`preview-q-${qIdx}`}
                      className="text-ink-muted"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            )}

            {q.type === 'checkbox' && (
              <div className="space-y-1.5 pl-1">
                {(q.options || []).map((opt: string, optIdx: number) => (
                  <label
                    key={optIdx}
                    className="flex items-center gap-2 text-caption text-ink"
                  >
                    <input
                      type="checkbox"
                      disabled
                      className="rounded text-ink-muted"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </Card>
  );
}

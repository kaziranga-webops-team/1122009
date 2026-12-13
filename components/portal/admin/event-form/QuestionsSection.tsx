'use client';

import { GripVertical, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/portal/ui/Button';
import type { CustomQuestionsState } from './useCustomQuestions';
import { QuestionOptionsEditor } from './QuestionOptionsEditor';

// Extra questions asked at registration, on top of the default profile fields.
export function QuestionsSection({ questions }: { questions: CustomQuestionsState }) {
  const {
    customQuestions,
    handleAddQuestion,
    draggedQId,
    setDraggedQId,
    dragOverQId,
    setDragOverQId,
    handleReorderQuestion,
    handleRemoveQuestion,
    updateQuestion,
  } = questions;

  return (
    <div id="ef-questions" className="scroll-mt-32 space-y-4 pt-4 border-t border-hairline">
      <div className="flex items-start sm:items-center justify-between gap-4 flex-col sm:flex-row">
        <div>
          <h3 className="ed-subhead text-ink">
            Extra questions
          </h3>
          <p className="text-micro text-ink-muted mt-0.5">
            Add custom questions for participants during registration.
          </p>
          <div className="mt-2 text-caption text-ink bg-surface-sunken px-3 py-2 rounded-lg border border-hairline">
            <span className="font-bold text-ink">Default fields:</span> Name, Email, Phone,
            Region, Level, and Programme.
          </div>
        </div>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          leftIcon={<Plus className="w-3.5 h-3.5" />}
          onClick={handleAddQuestion}
          className="shrink-0"
        >
          Add Question
        </Button>
      </div>

      {customQuestions.map((q, idx) => (
        <div
          key={q.id}
          draggable={customQuestions.length > 1}
          onDragStart={(e) => {
            e.dataTransfer.setData('text/plain', q.id);
            setDraggedQId(q.id);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            if (dragOverQId !== q.id) setDragOverQId(q.id);
          }}
          onDragLeave={() => {
            if (dragOverQId === q.id) setDragOverQId(null);
          }}
          onDrop={(e) => {
            e.preventDefault();
            const sourceId = e.dataTransfer.getData('text/plain') || draggedQId;
            if (sourceId) handleReorderQuestion(sourceId, q.id);
            setDraggedQId(null);
            setDragOverQId(null);
          }}
          onDragEnd={() => {
            setDraggedQId(null);
            setDragOverQId(null);
          }}
          className={`p-4 bg-surface-sunken rounded-xl border relative group transition-all duration-150 flex items-center gap-2.5 ${
            dragOverQId === q.id && draggedQId !== q.id
              ? 'border-hairline ring-2 ring-accent/20 bg-surface-sunken scale-[1.01]'
              : 'border-hairline'
          } ${draggedQId === q.id ? 'opacity-40 border-dashed' : ''}`}
        >
          {customQuestions.length > 1 && (
            <div
              className="cursor-grab active:cursor-grabbing text-ink-faint hover:text-ink-faint p-1 -ml-1 select-none transition-colors shrink-0"
              title="Drag to reposition"
            >
              <GripVertical className="w-4 h-4" />
            </div>
          )}

          <div className="flex-1 space-y-3">
            <button
              type="button"
              onClick={() => handleRemoveQuestion(q.id)}
              className="absolute top-3 right-3 p-1.5 text-signal-danger hover:bg-signal-danger/10 hover:text-signal-danger rounded-lg transition-colors"
              title="Delete question"
            >
              <Trash2 className="w-4 h-4" />
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 pr-10">
              <div className="sm:col-span-6">
                <label className="block text-caption font-bold text-ink-muted tracking-wider mb-1">
                  Question <span className="text-signal-danger">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={q.question}
                  onChange={(e) => updateQuestion(q.id, 'question', e.target.value)}
                  placeholder={
                    q.type === 'textarea'
                      ? 'e.g. Describe your project proposal or abstract...'
                      : q.type === 'radio'
                        ? 'e.g. Select your preferred workshop track / slot'
                        : q.type === 'checkbox'
                          ? 'e.g. Select all technical skills / tools you know'
                          : 'e.g. GitHub Username, T-shirt Size, Roll Number'
                  }
                  className="ed-field text-caption"
                />
              </div>
              <div className="sm:col-span-4">
                <label className="block text-caption font-bold text-ink-muted tracking-wider mb-1">
                  Format
                </label>
                <select
                  value={q.type}
                  onChange={(e) => updateQuestion(q.id, 'type', e.target.value)}
                  className="ed-select text-caption py-2"
                >
                  <option value="text">Short Text</option>
                  <option value="textarea">Paragraph</option>
                  <option value="radio">Multiple Choice (Radio)</option>
                  <option value="checkbox">Checkboxes</option>
                </select>
              </div>
              <div className="sm:col-span-2 flex items-center pt-5">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={q.required}
                    onChange={(e) => updateQuestion(q.id, 'required', e.target.checked)}
                    className="w-4 h-4 rounded border-hairline text-ink-muted focus:ring-accent/30 bg-surface-raised"
                  />
                  <span className="text-caption font-bold text-ink">Required</span>
                </label>
              </div>
            </div>

            {(q.type === 'radio' || q.type === 'checkbox') && (
              <QuestionOptionsEditor q={q} questions={questions} />
            )}
          </div>
        </div>
      ))}
      {customQuestions.length === 0 && (
        <div className="text-caption text-ink-faint italic p-4 text-center border border-dashed border-hairline rounded-xl">
          No custom questions added.
        </div>
      )}
    </div>
  );
}

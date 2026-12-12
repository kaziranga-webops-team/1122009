'use client';

import { GripVertical, Plus, Trash2 } from 'lucide-react';
import type { CustomQuestionsState } from './useCustomQuestions';

interface QuestionOptionsEditorProps {
  q: any;
  questions: CustomQuestionsState;
}

// Choices for a multiple-choice or checkbox question, with drag-to-reorder.
export function QuestionOptionsEditor({ q, questions }: QuestionOptionsEditorProps) {
  const {
    handleAddOption,
    draggedOpt,
    setDraggedOpt,
    dragOverOpt,
    setDragOverOpt,
    handleReorderOption,
    handleUpdateOption,
    handleRemoveOption,
  } = questions;

  return (
    <div className="pt-3 border-t border-hairline/80 space-y-2.5">
      <div className="flex items-center justify-between">
        <label className="block text-caption font-semibold text-ink-muted">
          Choices <span className="text-signal-danger">*</span>
        </label>
        <button
          type="button"
          onClick={() => handleAddOption(q.id)}
          className="inline-flex items-center gap-1 text-caption font-bold text-accent hover:underline cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Option</span>
        </button>
      </div>

      <div className="space-y-2">
        {(!q.options || q.options.length === 0 ? [''] : q.options).map(
          (opt: string, optIdx: number) => {
            const isDragging = draggedOpt?.qId === q.id && draggedOpt?.index === optIdx;
            const isDragOver =
              dragOverOpt?.qId === q.id && dragOverOpt?.index === optIdx && !isDragging;
            const hasMultipleOpts = (q.options || []).length > 1;

            return (
              <div
                key={optIdx}
                draggable={hasMultipleOpts}
                onDragStart={(e) => {
                  e.stopPropagation();
                  e.dataTransfer.setData(
                    'text/plain',
                    JSON.stringify({ qId: q.id, index: optIdx }),
                  );
                  setDraggedOpt({ qId: q.id, index: optIdx });
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (
                    draggedOpt?.qId === q.id &&
                    (dragOverOpt?.index !== optIdx || dragOverOpt?.qId !== q.id)
                  ) {
                    setDragOverOpt({ qId: q.id, index: optIdx });
                  }
                }}
                onDragLeave={(e) => {
                  e.stopPropagation();
                  if (dragOverOpt?.qId === q.id && dragOverOpt?.index === optIdx) {
                    setDragOverOpt(null);
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (draggedOpt && draggedOpt.qId === q.id) {
                    handleReorderOption(q.id, draggedOpt.index, optIdx);
                  }
                  setDraggedOpt(null);
                  setDragOverOpt(null);
                }}
                onDragEnd={(e) => {
                  e.stopPropagation();
                  setDraggedOpt(null);
                  setDragOverOpt(null);
                }}
                className={`flex items-center gap-2 transition-all duration-150 rounded-xl p-1 -m-1 ${
                  isDragOver ? 'ring-2 ring-accent/40 bg-accent-soft scale-[1.01]' : ''
                } ${isDragging ? 'opacity-40 border-dashed' : ''}`}
              >
                {hasMultipleOpts && (
                  <div
                    className="cursor-grab active:cursor-grabbing text-ink-faint hover:text-ink-faint p-0.5 select-none transition-colors shrink-0"
                    title="Drag to reposition option"
                  >
                    <GripVertical className="w-3.5 h-3.5" />
                  </div>
                )}

                <span className="w-5 text-center text-caption font-mono text-ink-faint shrink-0">
                  {optIdx + 1}.
                </span>
                <input
                  type="text"
                  required
                  value={opt}
                  onChange={(e) => handleUpdateOption(q.id, optIdx, e.target.value)}
                  placeholder={`Option ${optIdx + 1}`}
                  className="ed-field text-caption py-1.5 flex-1"
                />
                {q.options && q.options.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveOption(q.id, optIdx)}
                    className="p-1.5 text-signal-danger hover:text-signal-danger hover:bg-signal-danger/10 rounded-lg shrink-0 transition-colors"
                    title="Delete option"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          },
        )}
      </div>
    </div>
  );
}

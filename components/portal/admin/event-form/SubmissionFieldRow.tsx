'use client';

import { GripVertical, Trash2 } from 'lucide-react';
import type { SubmissionsState } from './useSubmissionsState';

interface SubmissionFieldRowProps {
  req: any;
  // Fields in the same list; drag and delete only show when there are two or more.
  count: number;
  submissions: SubmissionsState;
  linkPlaceholder: string;
  textPlaceholder: string;
}

// One submission field (label, format, required) in the during- or after-registration list.
export function SubmissionFieldRow({
  req,
  count,
  submissions,
  linkPlaceholder,
  textPlaceholder,
}: SubmissionFieldRowProps) {
  const {
    draggedReqId,
    setDraggedReqId,
    dragOverReqId,
    setDragOverReqId,
    handleReorderSubmissionReq,
    handleRemoveSubmissionReq,
    updateSubmissionReq,
  } = submissions;

  return (
    <div
      draggable={count > 1}
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', req.id);
        setDraggedReqId(req.id);
      }}
      onDragOver={(e) => {
        e.preventDefault();
        if (dragOverReqId !== req.id) setDragOverReqId(req.id);
      }}
      onDragLeave={() => {
        if (dragOverReqId === req.id) setDragOverReqId(null);
      }}
      onDrop={(e) => {
        e.preventDefault();
        const sourceId = e.dataTransfer.getData('text/plain') || draggedReqId;
        if (sourceId) handleReorderSubmissionReq(sourceId, req.id);
        setDraggedReqId(null);
        setDragOverReqId(null);
      }}
      onDragEnd={() => {
        setDraggedReqId(null);
        setDragOverReqId(null);
      }}
      className={`p-3.5 bg-surface-sunken rounded-xl border relative group transition-all duration-150 flex items-center gap-2.5 ${
        dragOverReqId === req.id && draggedReqId !== req.id
          ? 'border-hairline ring-2 ring-accent/20 bg-surface-sunken scale-[1.01]'
          : 'border-hairline'
      } ${draggedReqId === req.id ? 'opacity-40 border-dashed' : ''}`}
    >
      {count > 1 && (
        <div
          className="cursor-grab active:cursor-grabbing text-ink-faint hover:text-ink-faint p-1 -ml-1 select-none transition-colors shrink-0"
          title="Drag to reposition"
        >
          <GripVertical className="w-4 h-4" />
        </div>
      )}

      {count > 1 && (
        <button
          type="button"
          onClick={() => handleRemoveSubmissionReq(req.id)}
          className="absolute top-2.5 right-2.5 p-1.5 text-signal-danger hover:bg-signal-danger/10 hover:text-signal-danger rounded-lg transition-colors"
          title="Delete field"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      )}

      <div
        className={`grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-center flex-1 ${count > 1 ? 'pr-8' : ''}`}
      >
        <div className="sm:col-span-6">
          <label className="block text-micro font-bold text-ink-muted mb-1">
            Field Label <span className="text-signal-danger">*</span>
          </label>
          <input
            type="text"
            required
            value={req.label}
            onChange={(e) =>
              updateSubmissionReq(req.id, 'label', e.target.value)
            }
            placeholder={
              req.type === 'LINK'
                ? linkPlaceholder
                : textPlaceholder
            }
            className="ed-field text-caption py-1.5"
          />
        </div>
        <div className="sm:col-span-4">
          <label className="block text-micro font-bold text-ink-muted mb-1">
            Format
          </label>
          <select
            value={req.type}
            onChange={(e) =>
              updateSubmissionReq(req.id, 'type', e.target.value)
            }
            className="ed-select text-caption py-1.5"
          >
            <option value="LINK">URL Link</option>
            <option value="TEXT">Text Notes</option>
          </select>
        </div>
        <div className="sm:col-span-2 flex items-center pt-4 sm:pt-4">
          <label className="flex items-center gap-1.5 cursor-pointer text-caption font-semibold text-ink select-none">
            <input
              type="checkbox"
              checked={req.required !== false}
              onChange={(e) =>
                updateSubmissionReq(req.id, 'required', e.target.checked)
              }
              className="w-4 h-4 rounded border-hairline text-ink-muted focus:ring-accent/30 bg-surface-raised"
            />
            <span>Required</span>
          </label>
        </div>
      </div>
    </div>
  );
}

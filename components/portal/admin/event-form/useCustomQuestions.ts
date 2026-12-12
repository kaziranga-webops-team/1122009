'use client';

import { useState } from 'react';
import { EventItem } from '@/types/portal';

// Extra registration questions, their choices, and drag-to-reorder for both.
export function useCustomQuestions(initialData?: Partial<EventItem>) {
  const [customQuestions, setCustomQuestions] = useState<any[]>(initialData?.customQuestions || []);

  const handleAddQuestion = () => {
    setCustomQuestions([
      ...customQuestions,
      {
        id: Math.random().toString(36).slice(2, 9),
        question: '',
        type: 'text',
        required: true,
        options: [],
      },
    ]);
  };

  const handleRemoveQuestion = (id: string) => {
    setCustomQuestions(customQuestions.filter((q) => q.id !== id));
  };

  const updateQuestion = (id: string, field: string, value: any) => {
    setCustomQuestions(
      customQuestions.map((q) => {
        if (q.id === id) {
          const updated = { ...q, [field]: value };
          if (
            field === 'type' &&
            (value === 'radio' || value === 'checkbox') &&
            (!q.options || q.options.length === 0)
          ) {
            updated.options = ['', ''];
          }
          return updated;
        }
        return q;
      }),
    );
  };

  const handleAddOption = (questionId: string) => {
    setCustomQuestions(
      customQuestions.map((q) => {
        if (q.id === questionId) {
          return { ...q, options: [...(q.options || []), ''] };
        }
        return q;
      }),
    );
  };

  const handleUpdateOption = (questionId: string, optIndex: number, value: string) => {
    setCustomQuestions(
      customQuestions.map((q) => {
        if (q.id === questionId) {
          const newOptions = [...(q.options || [])];
          newOptions[optIndex] = value;
          return { ...q, options: newOptions };
        }
        return q;
      }),
    );
  };

  const handleRemoveOption = (questionId: string, optIndex: number) => {
    setCustomQuestions(
      customQuestions.map((q) => {
        if (q.id === questionId) {
          const newOptions = (q.options || []).filter((_: any, idx: number) => idx !== optIndex);
          return { ...q, options: newOptions };
        }
        return q;
      }),
    );
  };

  const [draggedOpt, setDraggedOpt] = useState<{ qId: string; index: number } | null>(null);
  const [dragOverOpt, setDragOverOpt] = useState<{ qId: string; index: number } | null>(null);

  const handleReorderOption = (questionId: string, sourceIndex: number, targetIndex: number) => {
    if (sourceIndex === targetIndex) return;
    setCustomQuestions(
      customQuestions.map((q) => {
        if (q.id === questionId) {
          const newOptions = [...(q.options || [])];
          const [moved] = newOptions.splice(sourceIndex, 1);
          newOptions.splice(targetIndex, 0, moved);
          return { ...q, options: newOptions };
        }
        return q;
      }),
    );
  };

  const [draggedQId, setDraggedQId] = useState<string | null>(null);
  const [dragOverQId, setDragOverQId] = useState<string | null>(null);

  const handleReorderQuestion = (sourceId: string, targetId: string) => {
    if (sourceId === targetId) return;
    setCustomQuestions((prev) => {
      const sourceIndex = prev.findIndex((q) => q.id === sourceId);
      const targetIndex = prev.findIndex((q) => q.id === targetId);
      if (sourceIndex === -1 || targetIndex === -1) return prev;
      const updated = [...prev];
      const [moved] = updated.splice(sourceIndex, 1);
      updated.splice(targetIndex, 0, moved);
      return updated;
    });
  };

  return {
    customQuestions,
    setCustomQuestions,
    handleAddQuestion,
    handleRemoveQuestion,
    updateQuestion,
    handleAddOption,
    handleUpdateOption,
    handleRemoveOption,
    draggedOpt,
    setDraggedOpt,
    dragOverOpt,
    setDragOverOpt,
    handleReorderOption,
    draggedQId,
    setDraggedQId,
    dragOverQId,
    setDragOverQId,
    handleReorderQuestion,
  };
}

export type CustomQuestionsState = ReturnType<typeof useCustomQuestions>;

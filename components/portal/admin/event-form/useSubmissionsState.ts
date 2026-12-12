'use client';

import { useState } from 'react';
import { EventItem } from '@/types/portal';

// What participants must hand in (during or after registration), the fields
// for each, and drag-to-reorder for those fields.
export function useSubmissionsState(initialData?: Partial<EventItem>) {
  const [requireSubmission, setRequireSubmission] = useState(
    initialData?.requireSubmission || false,
  );
  const [submissionTiming, setSubmissionTiming] = useState<string[]>(() => {
    if (Array.isArray(initialData?.submissionTiming)) return initialData.submissionTiming;
    if (typeof initialData?.submissionTiming === 'string') return [initialData.submissionTiming];
    return [];
  });
  const [submissionRequirements, setSubmissionRequirements] = useState<any[]>(() => {
    if (initialData?.submissionRequirements && initialData.submissionRequirements.length > 0) {
      const timings = Array.isArray(initialData?.submissionTiming)
        ? initialData.submissionTiming
        : typeof initialData?.submissionTiming === 'string'
          ? [initialData.submissionTiming]
          : [];
      return initialData.submissionRequirements.map((r: any) => ({
        ...r,
        timing:
          r.timing ||
          (timings.includes('DURING_REGISTRATION') ? 'DURING_REGISTRATION' : 'AFTER_REGISTRATION'),
        required: r.required !== false,
      }));
    }
    return [];
  });
  const [duringSubmissionInstructions, setDuringSubmissionInstructions] = useState(
    initialData?.duringSubmissionInstructions ||
      (initialData?.submissionTiming?.includes('DURING_REGISTRATION')
        ? initialData?.submissionInstructions
        : '') ||
      '',
  );
  const [afterSubmissionInstructions, setAfterSubmissionInstructions] = useState(
    initialData?.afterSubmissionInstructions ||
      (initialData?.submissionTiming?.includes('AFTER_REGISTRATION')
        ? initialData?.submissionInstructions
        : '') ||
      '',
  );
  const [submissionDeadline, setSubmissionDeadline] = useState(
    initialData?.submissionDeadline
      ? new Date(initialData.submissionDeadline).toISOString().slice(0, 16)
      : '',
  );

  const handleAddSubmissionReq = (
    timing: 'DURING_REGISTRATION' | 'AFTER_REGISTRATION' = 'DURING_REGISTRATION',
  ) => {
    setSubmissionRequirements([
      ...submissionRequirements,
      {
        id: Math.random().toString(36).slice(2, 9),
        label: '',
        type: 'LINK',
        timing,
        deadline: null,
        required: true,
      },
    ]);
  };
  const handleRemoveSubmissionReq = (id: string) => {
    setSubmissionRequirements(submissionRequirements.filter((r) => r.id !== id));
  };
  const updateSubmissionReq = (id: string, field: string, value: any) => {
    setSubmissionRequirements(
      submissionRequirements.map((r) => (r.id === id ? { ...r, [field]: value } : r)),
    );
  };

  const [draggedReqId, setDraggedReqId] = useState<string | null>(null);
  const [dragOverReqId, setDragOverReqId] = useState<string | null>(null);

  const handleReorderSubmissionReq = (sourceId: string, targetId: string) => {
    if (sourceId === targetId) return;
    setSubmissionRequirements((prev) => {
      const sourceIndex = prev.findIndex((r) => r.id === sourceId);
      const targetIndex = prev.findIndex((r) => r.id === targetId);
      if (sourceIndex === -1 || targetIndex === -1) return prev;
      const updated = [...prev];
      const [moved] = updated.splice(sourceIndex, 1);
      updated.splice(targetIndex, 0, moved);
      return updated;
    });
  };

  const handleToggleRequireSubmission = (checked: boolean) => {
    setRequireSubmission(checked);
  };

  const handleToggleDuringReg = (checked: boolean) => {
    if (checked) {
      setSubmissionTiming((prev) => [
        ...prev.filter((t) => t !== 'DURING_REGISTRATION'),
        'DURING_REGISTRATION',
      ]);
      const hasDuring = submissionRequirements.some(
        (r) => (r.timing || 'DURING_REGISTRATION') === 'DURING_REGISTRATION',
      );
      if (!hasDuring) {
        setSubmissionRequirements((prev) => [
          ...prev,
          {
            id: Math.random().toString(36).slice(2, 9),
            label: '',
            type: 'LINK',
            timing: 'DURING_REGISTRATION',
            deadline: null,
            required: true,
          },
        ]);
      }
    } else {
      setSubmissionTiming((prev) => prev.filter((t) => t !== 'DURING_REGISTRATION'));
    }
  };

  const handleToggleAfterReg = (checked: boolean) => {
    if (checked) {
      setSubmissionTiming((prev) => [
        ...prev.filter((t) => t !== 'AFTER_REGISTRATION'),
        'AFTER_REGISTRATION',
      ]);
      const hasAfter = submissionRequirements.some((r) => r.timing === 'AFTER_REGISTRATION');
      if (!hasAfter) {
        setSubmissionRequirements((prev) => [
          ...prev,
          {
            id: Math.random().toString(36).slice(2, 9),
            label: '',
            type: 'LINK',
            timing: 'AFTER_REGISTRATION',
            deadline: null,
            required: true,
          },
        ]);
      }
    } else {
      setSubmissionTiming((prev) => prev.filter((t) => t !== 'AFTER_REGISTRATION'));
    }
  };

  return {
    requireSubmission,
    setRequireSubmission,
    submissionTiming,
    setSubmissionTiming,
    submissionRequirements,
    setSubmissionRequirements,
    duringSubmissionInstructions,
    setDuringSubmissionInstructions,
    afterSubmissionInstructions,
    setAfterSubmissionInstructions,
    submissionDeadline,
    setSubmissionDeadline,
    handleAddSubmissionReq,
    handleRemoveSubmissionReq,
    updateSubmissionReq,
    draggedReqId,
    setDraggedReqId,
    dragOverReqId,
    setDragOverReqId,
    handleReorderSubmissionReq,
    handleToggleRequireSubmission,
    handleToggleDuringReg,
    handleToggleAfterReg,
  };
}

export type SubmissionsState = ReturnType<typeof useSubmissionsState>;

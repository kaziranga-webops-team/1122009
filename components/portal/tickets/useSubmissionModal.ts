'use client';

import { useState } from 'react';
import { Registration } from '@/types/portal';

/** Which registration's work-submission modal is open, and its starting answers. */
export function useSubmissionModal() {
  const [isSubmissionModalOpen, setIsSubmissionModalOpen] = useState(false);
  const [activeRegForSubmission, setActiveRegForSubmission] = useState<Registration | null>(null);
  const [submissionAnswers, setSubmissionAnswers] = useState<Record<string, string>>({});
  const [isSubmittingWork, setIsSubmittingWork] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);

  const openSubmissionModal = (reg: Registration) => {
    setActiveRegForSubmission(reg);
    if (reg.submissionAnswers) {
      setSubmissionAnswers(reg.submissionAnswers);
    } else if (reg.submissionContent) {
      setSubmissionAnswers({ legacy: reg.submissionContent });
    } else {
      setSubmissionAnswers({});
    }
    setSubmissionError(null);
    setIsSubmissionModalOpen(true);
  };

  return { isSubmissionModalOpen, setIsSubmissionModalOpen, activeRegForSubmission, openSubmissionModal };
}

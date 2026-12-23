'use client';

import type React from 'react';
import type { EventItem } from '@/types/portal';
import { isValidUrl } from '@/lib/portal/utils/urlValidation';
import { cleanPhone, PHONE_RE } from '@/lib/portal/utils/phone';
import type { RegistrationFormState } from './types';

/**
 * The form's submit handler: checks every field in the order the member sees
 * them, then saves straight away. Built on every render (not a hook) so it
 * can use the event once it is known.
 */
export function createProceedToReview(
  form: RegistrationFormState,
  event: EventItem,
  handleFinalSubmit: (e?: React.FormEvent) => Promise<void>
) {
  const {
    phone, region, level, programme,
    customAnswers, submissionAnswers,
    setError,
    teamName, teammateEmails,
    isInitiator,
    hasDuringSubmissions, duringSubmissionReqs,
  } = form;

  const handleProceedToReview = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!PHONE_RE.test(cleanPhone(phone))) {
      setError('Enter a 10-digit WhatsApp number, like 98765 43210.');
      return;
    }

    if (!region.trim()) {
      setError('Your region is missing from the house list. Message your regional coordinator to fix it.');
      return;
    }
    if (!level.trim()) {
      setError('Please select your academic level.');
      return;
    }
    if (!programme.trim()) {
      setError('Please select your programme.');
      return;
    }

    if (isInitiator && teammateEmails.length > 0) {
      if (!teamName.trim()) {
        setError('Team Name is required when registering as a team.');
        return;
      }
      if (teamName.trim().length < 2) {
        setError('Team Name must be at least 2 characters.');
        return;
      }
    }

    // Validate custom questions
    if (event.customQuestions) {
      for (const q of event.customQuestions) {
        const answer = customAnswers[q.id];
        if (q.required) {
          if (!answer || (Array.isArray(answer) && answer.length === 0)) {
            setError(`Please answer the required question: "${q.question}"`);
            return;
          }
        }
        if (typeof answer === 'string' && answer.trim()) {
          const isLinkQuestion = /(link|url|drive|github|portfolio|figma|website|linkedin|repo)/i.test(q.question);
          if (isLinkQuestion && !isValidUrl(answer.trim())) {
            setError(`Please enter a valid web link (e.g. https://...) for: "${q.question}"`);
            return;
          }
        }
      }
    }

    // Validate during-registration submissions
    if (hasDuringSubmissions) {
      for (const req of duringSubmissionReqs) {
        const val = (submissionAnswers[req.id] || '').trim();
        if (req.required !== false && !val) {
          setError(`Please provide your submission for: ${req.label}`);
          return;
        }
        if (req.type === 'LINK' && val && !isValidUrl(val)) {
          setError(`Please enter a valid web link (e.g. https://...) for: "${req.label}"`);
          return;
        }
      }
    }

    // One step: the form is the confirmation. Details are already filled in from the profile.
    void handleFinalSubmit();
  };

  return handleProceedToReview;
}

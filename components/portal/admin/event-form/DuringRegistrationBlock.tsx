'use client';

import { FileText, Plus } from 'lucide-react';
import { Button } from '@/components/portal/ui/Button';
import type { SubmissionsState } from './useSubmissionsState';
import { SubmissionFieldRow } from './SubmissionFieldRow';

interface DuringRegistrationBlockProps {
  submissions: SubmissionsState;
  registrationDeadline: string;
}

// Fields collected inside the registration popup; due by the registration deadline.
export function DuringRegistrationBlock({
  submissions,
  registrationDeadline,
}: DuringRegistrationBlockProps) {
  const {
    submissionRequirements,
    handleAddSubmissionReq,
    duringSubmissionInstructions,
    setDuringSubmissionInstructions,
  } = submissions;

  const duringReqs = submissionRequirements.filter(
    (r) => (r.timing || 'DURING_REGISTRATION') === 'DURING_REGISTRATION',
  );
  return (
    <div className="p-4 rounded-xl bg-surface-raised border border-hairline space-y-3.5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-hairline">
        <div>
          <h4 className="text-caption font-bold font-display text-ink flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-ink-muted" />
            <span>During Registration</span>
          </h4>
          <p className="text-micro text-ink-muted">
            Collected directly inside the registration popup.
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={() => handleAddSubmissionReq('DURING_REGISTRATION')}
          leftIcon={<Plus className="w-3 h-3" />}
        >
          Add Field
        </Button>
      </div>

      {/* Deadline indicator banner */}
      <div className="p-2.5 rounded-lg bg-surface-sunken border border-hairline text-caption text-ink-muted flex items-center justify-between">
        <span className="font-semibold">Deadline:</span>
        <span className="font-mono text-ink font-bold">
          Registration Deadline{' '}
          {registrationDeadline
            ? `(${new Date(registrationDeadline).toLocaleString()})`
            : ''}
        </span>
      </div>

      {/* Field List for During Registration */}
      <div className="space-y-2.5">
        {duringReqs.map((req) => (
          <SubmissionFieldRow
            key={req.id}
            req={req}
            count={duringReqs.length}
            submissions={submissions}
            linkPlaceholder="e.g. GitHub Repo, Figma Design, Drive Link, Demo Video"
            textPlaceholder="e.g. Project Abstract, Solution Summary, Team Bio"
          />
        ))}

        {duringReqs.length === 0 && (
          <div className="text-caption text-ink-faint italic p-3 text-center border border-dashed border-hairline rounded-xl">
            No fields added for During Registration. Click"+ Add Field" above to add
            submission fields.
          </div>
        )}
      </div>

      {/* Submission Instructions for During Registration */}
      <div className="pt-2 border-t border-hairline">
        <label className="block text-caption font-bold text-ink mb-1">
          Instructions & Guidelines
        </label>
        <textarea
          rows={2}
          value={duringSubmissionInstructions}
          onChange={(e) => setDuringSubmissionInstructions(e.target.value)}
          placeholder='e.g. Ensure sharing permissions are set to "Anyone with the link can view".'
          className="ed-field text-caption"
        />
      </div>
    </div>
  );
}

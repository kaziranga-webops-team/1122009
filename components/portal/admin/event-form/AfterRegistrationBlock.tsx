'use client';

import { Clock, Plus } from 'lucide-react';
import { Button } from '@/components/portal/ui/Button';
import type { SubmissionsState } from './useSubmissionsState';
import { SubmissionFieldRow } from './SubmissionFieldRow';

interface AfterRegistrationBlockProps {
  submissions: SubmissionsState;
  startDateTime: string;
}

// Fields handed in later from the participant's dashboard, with their own deadline.
export function AfterRegistrationBlock({ submissions, startDateTime }: AfterRegistrationBlockProps) {
  const {
    submissionRequirements,
    handleAddSubmissionReq,
    submissionDeadline,
    setSubmissionDeadline,
    afterSubmissionInstructions,
    setAfterSubmissionInstructions,
  } = submissions;

  const afterReqs = submissionRequirements.filter(
    (r) => r.timing === 'AFTER_REGISTRATION',
  );
  return (
    <div className="p-4 rounded-xl bg-surface-raised border border-hairline space-y-3.5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-hairline">
        <div>
          <h4 className="text-caption font-bold font-display text-ink flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-ink-muted" />
            <span>After Registration</span>
          </h4>
          <p className="text-micro text-ink-muted">
            Submitted or updated via participant dashboard.
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={() => handleAddSubmissionReq('AFTER_REGISTRATION')}
          leftIcon={<Plus className="w-3 h-3" />}
        >
          Add Field
        </Button>
      </div>

      {/* Submission Deadline Picker */}
      <div>
        <label className="block text-caption font-bold text-ink mb-1">
          Submission Deadline
        </label>
        <input
          type="datetime-local"
          value={submissionDeadline}
          onChange={(e) => setSubmissionDeadline(e.target.value)}
          className="ed-field text-caption"
        />
        <span className="text-micro text-ink-faint">
          Defaults to event start date (
          {startDateTime
            ? new Date(startDateTime).toLocaleString()
            : 'event start date'}
          ) if left blank.
        </span>
      </div>

      {/* Field List for After Registration */}
      <div className="space-y-2.5 pt-1">
        {afterReqs.map((req) => (
          <SubmissionFieldRow
            key={req.id}
            req={req}
            count={afterReqs.length}
            submissions={submissions}
            linkPlaceholder="e.g. Final GitHub Repo, Deployment URL, Figma Link"
            textPlaceholder="e.g. Final Report Summary, Submission Notes, Change Log"
          />
        ))}

        {afterReqs.length === 0 && (
          <div className="text-caption text-ink-faint italic p-3 text-center border border-dashed border-hairline rounded-xl">
            No fields added for After Registration. Click"+ Add Field" above to add
            submission fields.
          </div>
        )}
      </div>

      {/* Submission Instructions for After Registration */}
      <div className="pt-2 border-t border-hairline">
        <label className="block text-caption font-bold text-ink mb-1">
          Instructions & Guidelines
        </label>
        <textarea
          rows={2}
          value={afterSubmissionInstructions}
          onChange={(e) => setAfterSubmissionInstructions(e.target.value)}
          placeholder="e.g. Submit public repositories or demo links before the deadline."
          className="ed-field text-caption"
        />
      </div>
    </div>
  );
}

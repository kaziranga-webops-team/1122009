'use client';

import type { EventFormState } from './useEventFormState';
import type { SubmissionsState } from './useSubmissionsState';
import { DuringRegistrationBlock } from './DuringRegistrationBlock';
import { AfterRegistrationBlock } from './AfterRegistrationBlock';

interface SubmissionsSectionProps {
  form: EventFormState;
  submissions: SubmissionsState;
}

// On/off switch for submissions, when they are collected, and the field lists.
export function SubmissionsSection({ form, submissions }: SubmissionsSectionProps) {
  const { registrationDeadline, startDateTime } = form;
  const {
    requireSubmission,
    handleToggleRequireSubmission,
    submissionTiming,
    handleToggleDuringReg,
    handleToggleAfterReg,
  } = submissions;

  return (
    <div id="ef-entries" className="scroll-mt-32 space-y-4 pt-4 border-t border-hairline">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="ed-subhead text-ink">
            Entries to collect
          </h3>
          <p className="text-micro text-ink-muted mt-0.5">
            Collect links, files, or written responses from participants.
          </p>
        </div>
        <label className="relative inline-flex items-center cursor-pointer">
          <input
            type="checkbox"
            checked={requireSubmission}
            onChange={(e) => handleToggleRequireSubmission(e.target.checked)}
            className="sr-only peer"
          />
          <div className="w-11 h-6 bg-surface-sunken peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-hairline after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand"></div>
        </label>
      </div>

      {requireSubmission && (
        <div className="p-4 bg-surface-sunken rounded-xl border border-hairline space-y-5 animate-in fade-in duration-200">
          {/* Timing Toggle (During vs After Registration) */}
          <div>
            <label className="block text-caption font-bold text-ink mb-2">
              Submission Timing <span className="text-signal-danger">*</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label
                className={`flex items-start gap-3 p-3.5 rounded-xl border transition-all cursor-pointer ${
                  submissionTiming.includes('DURING_REGISTRATION')
                    ? 'border-hairline bg-surface-raised ring-2 ring-accent/20'
                    : 'border-hairline hover:bg-surface-raised'
                }`}
              >
                <input
                  type="checkbox"
                  name="submissionTiming"
                  value="DURING_REGISTRATION"
                  checked={submissionTiming.includes('DURING_REGISTRATION')}
                  onChange={(e) => handleToggleDuringReg(e.target.checked)}
                  className="mt-1 text-ink-muted focus:ring-accent/30 rounded"
                />
                <div>
                  <div className="text-caption font-bold font-display text-ink">
                    During Registration
                  </div>
                  <div className="text-micro text-ink-muted mt-0.5 leading-relaxed">
                    Collected directly inside the registration popup.
                  </div>
                </div>
              </label>

              <label
                className={`flex items-start gap-3 p-3.5 rounded-xl border transition-all cursor-pointer ${
                  submissionTiming.includes('AFTER_REGISTRATION')
                    ? 'border-hairline bg-surface-raised ring-2 ring-accent/20'
                    : 'border-hairline hover:bg-surface-raised'
                }`}
              >
                <input
                  type="checkbox"
                  name="submissionTiming"
                  value="AFTER_REGISTRATION"
                  checked={submissionTiming.includes('AFTER_REGISTRATION')}
                  onChange={(e) => handleToggleAfterReg(e.target.checked)}
                  className="mt-1 text-ink-muted focus:ring-accent/30 rounded"
                />
                <div>
                  <div className="text-caption font-bold font-display text-ink">
                    After Registration
                  </div>
                  <div className="text-micro text-ink-muted mt-0.5 leading-relaxed">
                    Submitted or updated via participant dashboard.
                  </div>
                </div>
              </label>
            </div>

            {submissionTiming.length === 0 && (
              <p className="text-caption text-signal-danger font-semibold mt-2">
                Please select at least one collection timing (During Registration, After
                Registration, or both).
              </p>
            )}
          </div>

          {/* Section 1: During Registration Deliverables */}
          {submissionTiming.includes('DURING_REGISTRATION') && (
            <DuringRegistrationBlock
              submissions={submissions}
              registrationDeadline={registrationDeadline}
            />
          )}

          {/* Section 2: After Registration Deliverables */}
          {submissionTiming.includes('AFTER_REGISTRATION') && (
            <AfterRegistrationBlock submissions={submissions} startDateTime={startDateTime} />
          )}
        </div>
      )}
    </div>
  );
}

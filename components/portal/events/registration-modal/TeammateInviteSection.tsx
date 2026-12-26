'use client';

import { useId } from 'react';
import { Button } from '@/components/portal/ui/Button';
import { AlertCircle, Loader2, Plus, X } from 'lucide-react';
import { FieldLabel } from './fields';
import type { RegistrationFormState } from './types';

interface TeammateInviteSectionProps {
  form: RegistrationFormState;
  handleAddTeammate: () => Promise<void>;
  handleRemoveTeammate: (email: string) => void;
}

/** A team leader adds teammates by email (checked as they go) and names the team. */
export function TeammateInviteSection({ form, handleAddTeammate, handleRemoveTeammate }: TeammateInviteSectionProps) {
  const {
    teamName, setTeamName,
    teammateInput, setTeammateInput,
    teammateEmails,
    teammateError, setTeammateError,
    isVerifyingEmail,
    maxTeamSize,
  } = form;
  const id = useId();
  const full = teammateEmails.length >= maxTeamSize - 1;

  return (
    <div className="space-y-5 border-t border-hairline pt-5">
      <div>
        <div className="flex items-baseline justify-between gap-3">
          <h4 className="font-display text-[1.125rem] font-bold leading-tight text-ink">Your team</h4>
          <p className="shrink-0 text-[0.875rem] font-semibold tabular-nums text-ink-muted">
            {teammateEmails.length + 1} of {maxTeamSize}
          </p>
        </div>
        <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-ink-muted">
          {full ? 'Your team is full.' : 'Invite teammates by student email and they can accept in the portal. You can also do this later.'}
        </p>
      </div>

      {teammateEmails.length > 0 && (
        <ul className="space-y-2">
          {teammateEmails.map((email) => (
            <li key={email} className="flex min-h-12 items-center justify-between gap-2 rounded-[10px] bg-surface-sunken pl-3.5 pr-1">
              <span className="min-w-0 truncate text-[0.9375rem] text-ink">{email}</span>
              <button
                type="button"
                onClick={() => handleRemoveTeammate(email)}
                aria-label={`Remove ${email}`}
                className="grid h-10 w-10 shrink-0 place-items-center rounded-[8px] text-ink-muted transition-colors hover:bg-signal-danger/10 hover:text-signal-danger"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}

      {!full && (
        <div>
          <FieldLabel htmlFor={`${id}-mate`}>Teammate&rsquo;s email</FieldLabel>
          <div className="flex items-center gap-2">
            <input
              id={`${id}-mate`}
              type="email"
              value={teammateInput}
              onChange={(e) => { setTeammateInput(e.target.value); setTeammateError(null); }}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddTeammate(); } }}
              placeholder="name@ds.study.iitm.ac.in"
              aria-invalid={teammateError ? true : undefined}
              className="ed-field ed-field--roomy min-w-0 flex-1"
            />
            <Button
              type="button"
              variant="secondary"
              onClick={handleAddTeammate}
              disabled={!teammateInput.trim() || isVerifyingEmail}
              leftIcon={isVerifyingEmail ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            >
              {isVerifyingEmail ? 'Checking' : 'Add'}
            </Button>
          </div>
          {teammateError && (
            <p role="alert" className="mt-2 flex items-start gap-1.5 text-[0.875rem] text-signal-danger">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              {teammateError}
            </p>
          )}
        </div>
      )}

      {teammateEmails.length > 0 && (
        <div>
          <FieldLabel htmlFor={`${id}-team`} required>
            Team name
          </FieldLabel>
          <input
            id={`${id}-team`}
            type="text"
            value={teamName}
            onChange={(e) => setTeamName(e.target.value)}
            placeholder="The Innovators"
            className="ed-field ed-field--roomy"
            required
          />
        </div>
      )}
    </div>
  );
}

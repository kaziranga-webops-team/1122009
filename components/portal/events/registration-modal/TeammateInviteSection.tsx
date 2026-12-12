'use client';

import React from 'react';
import { Button } from '@/components/portal/ui/Button';
import { Badge } from '@/components/portal/ui/Badge';
import { CheckCircle2, User, AlertCircle, Users, Plus, X, Mail, Loader2 } from 'lucide-react';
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

  return (
    <div className="space-y-3 pt-4 border-t border-hairline">
      <div className="flex items-center justify-between">
        <h3 className="text-caption font-semibold text-ink flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5 text-ink-faint" />
          Invite Teammates
        </h3>
        <Badge tone="accent" size="sm">
          {teammateEmails.length + 1} / {maxTeamSize} members
        </Badge>
      </div>

      <div className="p-2.5 rounded-xl bg-surface-sunken border border-hairline text-caption text-ink-muted leading-relaxed">
        Invite up to <strong className="text-ink">{maxTeamSize - 1}</strong> teammates by student email. They will be notified in-app to accept or decline. You can also invite teammates later from your dashboard.
      </div>

      {teammateEmails.length >= maxTeamSize - 1 ? (
        <div className="p-3 rounded-xl bg-signal-live/10 border border-signal-live/25 flex items-center gap-2 text-caption text-signal-live">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-signal-live" />
          <span>
            <strong>Team is full!</strong> You have added the maximum allowed number of teammates ({maxTeamSize - 1}).
          </span>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-ink-faint" />
              <input
                type="email"
                value={teammateInput}
                onChange={(e) => { setTeammateInput(e.target.value); setTeammateError(null); }}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddTeammate(); } }}
                placeholder="teammate@ds.study.iitm.ac.in"
                className="ed-field text-caption pl-9"
              />
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleAddTeammate}
              disabled={!teammateInput.trim() || isVerifyingEmail}
              leftIcon={isVerifyingEmail ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
            >
              {isVerifyingEmail ? 'Checking' : 'Add'}
            </Button>
          </div>
          {teammateError && (
            <div className="text-caption text-signal-danger flex items-center gap-1">
              <AlertCircle className="w-3 h-3 shrink-0" />
              {teammateError}
            </div>
          )}
          <div className="text-micro text-ink-faint text-right">
            {maxTeamSize - 1 - teammateEmails.length} invite(s) remaining
          </div>
        </div>
      )}

      {/* Added teammates list */}
      {teammateEmails.length > 0 && (
        <div className="space-y-4">
          <div className="space-y-1.5">
            {teammateEmails.map((email) => (
              <div
                key={email}
                className="flex items-center justify-between p-2.5 rounded-xl bg-surface-sunken border border-hairline"
              >
                <div className="flex items-center gap-2">
                  <User className="w-3.5 h-3.5 text-ink-faint" />
                  <span className="text-caption font-mono text-ink">{email}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleRemoveTeammate(email)}
                  className="p-1 text-ink-faint hover:text-signal-danger transition-colors rounded-lg hover:bg-signal-danger/10"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="space-y-1 border-t border-hairline pt-3">
            <label className="block text-caption font-bold text-ink">
              Team Name <span className="text-signal-danger">*</span>
            </label>
            <input
              type="text"
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              placeholder="E.g. The Innovators"
              className="ed-field text-caption"
              required={teammateEmails.length > 0}
            />
            <div className="text-micro text-ink-faint">
              Provide a name for your team.
            </div>
          </div>
        </div>
      )}

      {teammateEmails.length === 0 && (
        <div className="text-caption text-ink-faint italic">
          No teammates added yet. You can register solo and invite teammates later.
        </div>
      )}
    </div>
  );
}

'use client';

import React from 'react';
import type { EventItem, Registration, UserProfile } from '@/types/portal';
import { Button } from '@/components/portal/ui/Button';
import { Badge } from '@/components/portal/ui/Badge';
import { CheckCircle2, User, Phone, MapPin, GraduationCap, BookOpen, Users, Mail, Info, ArrowLeft, Edit3, ExternalLink } from 'lucide-react';
import { formatDate } from '@/lib/portal/utils/formatDate';
import type { RegistrationFormState } from './types';

interface ReviewViewProps {
  form: RegistrationFormState;
  event: EventItem;
  user: UserProfile;
  existingRegistration?: Registration | null;
  handleFinalSubmit: (e?: React.FormEvent) => Promise<void>;
}

/** A read-only summary of the registration, with a button to confirm it. */
export function ReviewView({ form, event, user, existingRegistration, handleFinalSubmit }: ReviewViewProps) {
  const {
    phone, region, level, programme,
    customAnswers, submissionAnswers,
    loading, setIsReviewing,
    teamName, teammateEmails,
    isTeamEvent, isJoiningTeam, isInitiator,
    duringSubmissionReqs, hasDuringSubmissions, hasAfterSubmissions,
  } = form;

  return (
    <div className="space-y-4">
      {/* 1. Target Event Summary Banner */}
      <div className="p-3.5 rounded-2xl bg-surface-sunken/70 dark:bg-white/[0.03] border border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-display font-bold text-title-sm text-ink truncate">
              {event.name}
            </span>
            {event.category && (
              <Badge tone="brand" size="sm">
                {Array.isArray(event.category) ? event.category.join(', ') : event.category}
              </Badge>
            )}
            <Badge tone={isTeamEvent ? 'accent' : 'neutral'} size="sm">
              {isTeamEvent ? (isJoiningTeam ? 'Team Member' : 'Team Event') : 'Solo Registration'}
            </Badge>
          </div>
          {event.venue && (
            <div className="text-micro text-ink-muted flex items-center gap-1">
              <MapPin className="w-3 h-3 text-ink-faint shrink-0" />
              <span className="truncate">{event.venue}</span>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => setIsReviewing(false)}
          className="text-micro font-bold text-accent hover:underline shrink-0 inline-flex items-center gap-1 cursor-pointer self-start sm:self-center"
        >
          <Edit3 className="w-3 h-3" />
          Change details
        </button>
      </div>

      {/* 2. Participant Profile Card */}
      <div className="p-4 rounded-2xl bg-surface-raised dark:bg-surface-sunken border border-hairline space-y-3 shadow-xs">
        <div className="flex items-center justify-between pb-2 border-b border-hairline">
          <span className="inline-flex items-center gap-1.5 text-caption font-display font-semibold text-ink">
            <User className="w-3.5 h-3.5 text-brand dark:text-accent" />
            Participant Information
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-0.5">
          {/* Full Name */}
          <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-surface-sunken/60 dark:bg-white/[0.03]">
            <div className="w-7 h-7 rounded-lg bg-brand-soft/70 dark:bg-brand/20 text-brand grid place-items-center shrink-0 mt-0.5">
              <User className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <span className="text-micro font-semibold text-ink-faint block">Full Name</span>
              <span className="font-bold text-ink text-caption truncate block">{user.name}</span>
            </div>
          </div>

          {/* Student Email */}
          <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-surface-sunken/60 dark:bg-white/[0.03]">
            <div className="w-7 h-7 rounded-lg bg-brand-soft/70 dark:bg-brand/20 text-brand grid place-items-center shrink-0 mt-0.5">
              <Mail className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="text-micro font-semibold text-ink-faint block">Student Email</span>
              <span className="font-mono text-ink text-caption break-all block">{user.email}</span>
            </div>
          </div>

          {/* WhatsApp Number */}
          <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-surface-sunken/60 dark:bg-white/[0.03]">
            <div className="w-7 h-7 rounded-lg bg-accent-soft/70 dark:bg-accent/20 text-accent grid place-items-center shrink-0 mt-0.5">
              <Phone className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <span className="text-micro font-semibold text-ink-faint block">WhatsApp Number</span>
              <span className="font-mono font-medium text-ink text-caption">{phone}</span>
            </div>
          </div>

          {/* Academic Details */}
          <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-surface-sunken/60 dark:bg-white/[0.03]">
            <div className="w-7 h-7 rounded-lg bg-accent-soft/70 dark:bg-accent/20 text-accent grid place-items-center shrink-0 mt-0.5">
              <GraduationCap className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <span className="text-micro font-semibold text-ink-faint block">Academic Profile</span>
              <span className="font-medium text-ink text-caption truncate block">
                {[region, level, programme].filter(Boolean).join(' • ') || 'Standard profile'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Team Setup Card (if applicable) */}
      {(isInitiator || isJoiningTeam || existingRegistration?.teamRole) && (
        <div className="p-4 rounded-2xl bg-surface-raised dark:bg-surface-sunken border border-hairline space-y-3 shadow-xs">
          <div className="flex items-center justify-between pb-2 border-b border-hairline">
            <span className="inline-flex items-center gap-1.5 text-caption font-display font-semibold text-ink">
              <Users className="w-3.5 h-3.5 text-accent" />
              Team Configuration
            </span>
            <Badge tone="accent" size="sm">
              {isJoiningTeam ? 'Team Member' : isInitiator ? 'Team Initiator' : existingRegistration?.teamRole}
            </Badge>
          </div>

          <div className="space-y-3 pt-0.5">
            {teamName.trim() && (
              <div className="flex items-center justify-between p-2.5 rounded-xl bg-surface-sunken/60 dark:bg-white/[0.03]">
                <span className="text-micro font-semibold text-ink-faint">Team Name</span>
                <span className="font-display font-bold text-ink text-caption">{teamName}</span>
              </div>
            )}

            {teammateEmails.length > 0 && (
              <div>
                <span className="text-micro font-semibold text-ink-faint block mb-2">
                  Invited Teammates ({teammateEmails.length})
                </span>
                <div className="flex flex-wrap gap-2">
                  {teammateEmails.map((email) => (
                    <span
                      key={email}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-sunken dark:bg-white/5 border border-hairline text-caption font-mono text-ink"
                    >
                      <Mail className="w-3 h-3 text-ink-faint shrink-0" />
                      {email}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. Custom Questions Answers (if any) */}
      {event.customQuestions && event.customQuestions.length > 0 && (
        <div className="p-4 rounded-2xl bg-surface-raised dark:bg-surface-sunken border border-hairline space-y-3 shadow-xs">
          <span className="inline-flex items-center gap-1.5 text-caption font-display font-semibold text-ink pb-2 border-b border-hairline block">
            <BookOpen className="w-3.5 h-3.5 text-brand dark:text-accent" />
            Questions &amp; Responses
          </span>
          <div className="space-y-2 pt-0.5">
            {event.customQuestions.map((q) => {
              const val = customAnswers[q.id];
              const displayVal = Array.isArray(val) ? val.join(', ') : (val || '—');
              return (
                <div key={q.id} className="p-2.5 rounded-xl bg-surface-sunken/60 dark:bg-white/[0.03] space-y-0.5">
                  <span className="text-micro text-ink-faint font-medium block">{q.question}</span>
                  <span className="text-caption font-bold text-ink block">{displayVal}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. During-Registration Submissions (if any) */}
      {hasDuringSubmissions && (
        <div className="p-4 rounded-2xl bg-surface-raised dark:bg-surface-sunken border border-hairline space-y-3 shadow-xs">
          <span className="inline-flex items-center gap-1.5 text-caption font-display font-semibold text-ink pb-2 border-b border-hairline block">
            <ExternalLink className="w-3.5 h-3.5 text-accent" />
            Event Submissions
          </span>
          <div className="space-y-2 pt-0.5">
            {duringSubmissionReqs.map((req) => {
              const val = (submissionAnswers[req.id] || '').trim();
              const isUrl = val.startsWith('http://') || val.startsWith('https://');
              return (
                <div key={req.id} className="p-2.5 rounded-xl bg-surface-sunken/60 dark:bg-white/[0.03] space-y-0.5">
                  <span className="text-micro text-ink-faint font-medium block">{req.label}</span>
                  {isUrl ? (
                    <a
                      href={val}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-caption font-bold text-brand dark:text-accent hover:underline break-all"
                    >
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      {val}
                    </a>
                  ) : (
                    <span className="text-caption font-bold text-ink">{val || '—'}</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 6. After-Registration Note */}
      {hasAfterSubmissions && (
        <div className="p-3 rounded-xl bg-signal-warn/10 border border-signal-warn/25 text-caption text-signal-warn leading-relaxed flex items-center gap-2">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Submissions can be uploaded or updated after registration from <strong>My Registrations</strong>
            {event.submissionDeadline ? ` before ${formatDate(event.submissionDeadline)}` : ''}.
          </span>
        </div>
      )}

      {/* 7. Reassurance Notice */}
      <div className="p-3 rounded-xl bg-brand-soft/40 dark:bg-brand/10 border border-brand/20 text-caption text-ink flex items-center gap-2.5">
        <CheckCircle2 className="w-4 h-4 text-brand dark:text-accent shrink-0" />
        <span className="text-caption text-ink-muted leading-relaxed">
          Please verify your information above. Once confirmed, your registration will be immediately recorded and added to your event dashboard.
        </span>
      </div>

      {/* 8. Review Action Buttons */}
      <div className="flex items-center justify-between gap-3 pt-3 border-t border-hairline">
        <Button
          type="button"
          variant="secondary"
          onClick={() => setIsReviewing(false)}
          leftIcon={<ArrowLeft className="w-4 h-4" />}
        >
          Back to Edit
        </Button>
        <Button
          type="button"
          variant="primary"
          onClick={() => handleFinalSubmit()}
          isLoading={loading}
          rightIcon={<CheckCircle2 className="w-4 h-4" />}
        >
          {existingRegistration
            ? 'Confirm Update'
            : isJoiningTeam
            ? 'Join Team & Register'
            : isInitiator && teammateEmails.length > 0
            ? 'Register & Send Invites'
            : 'Confirm Registration'}
        </Button>
      </div>
    </div>
  );
}

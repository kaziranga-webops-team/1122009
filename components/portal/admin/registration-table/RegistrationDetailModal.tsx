'use client';

import React from 'react';
import { ExternalLink } from 'lucide-react';
import type { Registration } from '@/types/portal';
import { Modal } from '@/components/portal/ui/Modal';
import { cn } from '@/lib/core/utils';
import { isUrl } from './utils';

interface RegistrationDetailModalProps {
  registration: Registration;
  onClose: () => void;
}

export const RegistrationDetailModal: React.FC<RegistrationDetailModalProps> = ({
  registration,
  onClose,
}) => (
  <Modal
    isOpen={!!registration}
    onClose={onClose}
    title={registration.nameSnapshot}
    subtitle={registration.emailSnapshot}
    maxWidth="lg"
  >
    <div className="space-y-5">
      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {[
          { label: 'Phone', value: registration.phoneSnapshot || 'Not provided' },
          { label: 'Region', value: registration.regionSnapshot || '—' },
          { label: 'Level', value: registration.levelSnapshot || '—' },
          { label: 'Programme', value: registration.programmeSnapshot || '—' },
          { label: 'Event', value: registration.eventTitle || '—' },
          { label: 'Type', value: registration.registrationType },
          {
            label: 'Registered',
            value: new Date(registration.createdAt).toLocaleString(),
          },
          { label: 'Reference', value: registration.id, mono: true },
        ].map((row) => (
          <div key={row.label}>
            <dt className="text-[0.75rem] font-medium text-ink-faint">
              {row.label}
            </dt>
            <dd
              className={cn(
                'text-caption text-ink font-medium mt-1 break-words',
                row.mono && 'font-mono text-micro',
              )}
            >
              {row.value}
            </dd>
          </div>
        ))}
      </dl>

      {registration.submissionContent && (
        <div className="p-4 rounded-xl bg-surface-sunken border border-hairline space-y-2">
          <p className="ed-subhead text-ink-faint">Submission</p>
          {isUrl(registration.submissionContent) ? (
            <a
              href={registration.submissionContent}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-start gap-1.5 text-caption font-semibold text-brand hover:underline break-all"
            >
              <span className="min-w-0">{registration.submissionContent}</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden />
            </a>
          ) : (
            <p className="p-3 rounded-lg bg-surface-raised border border-hairline text-micro font-mono text-ink-muted whitespace-pre-wrap">
              {registration.submissionContent}
            </p>
          )}
          {registration.submittedAt && (
            <p className="text-micro text-ink-faint">
              Submitted {new Date(registration.submittedAt).toLocaleString()}
            </p>
          )}
        </div>
      )}
    </div>
  </Modal>
);

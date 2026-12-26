'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Check, CircleAlert, Copy, ExternalLink, Loader2, Lock, Send } from 'lucide-react';
import type { FormDoc } from '@/lib/forms/types';
import { cn } from '@/lib/core/utils';
import { FormButton, FormButtonLink } from '@/components/forms/ui/FormButton';
import type { SaveState } from './useFormEditor';

const SAVE: Record<SaveState, { text: string; icon: React.ElementType; tone: string }> = {
  saved: { text: 'Saved', icon: Check, tone: 'text-ink-muted' },
  saving: { text: 'Saving…', icon: Loader2, tone: 'text-ink-muted' },
  unsaved: { text: 'Editing…', icon: Loader2, tone: 'text-ink-faint' },
  error: { text: 'Not saved', icon: CircleAlert, tone: 'text-accent' },
};

/** A form's state in words, with the colour it has everywhere in the portal. */
export const FORM_STATUS = {
  DRAFT: { text: 'Draft', cls: 'bg-surface-tint text-ink' },
  OPEN: { text: 'Open', cls: 'bg-signal-live/15 text-signal-live' },
  CLOSED: { text: 'Closed', cls: 'bg-signal-danger/12 text-signal-danger' },
} as const;

/** The top of the builder: which form this is, whether it is open and saved, and the few things to do with it. */
export const BuilderBar: React.FC<{
  form: FormDoc;
  state: SaveState;
  saveError: string | null;
  onRetry: () => void;
  onCopyLink: () => void;
  onOpen: () => void;
  onClose: () => void;
}> = ({ form, state, saveError, onRetry, onCopyLink, onOpen, onClose }) => {
  const save = SAVE[state];
  const status = FORM_STATUS[form.status];
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <div className="flex min-w-0 flex-1 basis-64 items-center gap-2">
        <Link href="/admin/forms" aria-label="Back to all forms" className="kz-focus -ml-2 grid h-11 w-11 shrink-0 place-items-center rounded-[8px] text-ink-muted hover:bg-surface-sunken hover:text-ink">
          <ArrowLeft className="h-5 w-5" aria-hidden />
        </Link>
        <div className="min-w-0">
          <h1 className="truncate font-display text-[1.125rem] font-bold leading-snug text-ink">{form.title || 'Untitled form'}</h1>
          <p className="flex items-center gap-2.5 text-[0.8125rem]">
            <span className={cn('rounded-[5px] px-1.5 py-px font-semibold', status.cls)}>{status.text}</span>
            <span className={cn('inline-flex items-center gap-1', save.tone)} aria-live="polite">
              <save.icon className={cn('h-3.5 w-3.5', state === 'saving' && 'animate-spin motion-reduce:animate-none')} aria-hidden />
              {save.text}
              {state === 'error' && (
                <button type="button" onClick={onRetry} className="font-semibold underline" title={saveError ?? ''}>
                  Try again
                </button>
              )}
            </span>
          </p>
        </div>
      </div>
      <div className="flex w-full gap-2 sm:w-auto [&>*]:flex-1 sm:[&>*]:flex-none">
        <FormButtonLink href={`/f/${form.id}`} external variant="outline" size="md" icon={ExternalLink}>
          {form.status === 'DRAFT' ? 'Preview' : 'Open form'}
        </FormButtonLink>
        {form.status !== 'DRAFT' && (
          <FormButton variant="outline" size="md" icon={Copy} onClick={onCopyLink}>
            Copy link
          </FormButton>
        )}
        {form.status === 'OPEN' ? (
          <FormButton variant="outline" size="md" icon={Lock} onClick={onClose}>
            Close
          </FormButton>
        ) : (
          <FormButton size="md" icon={Send} onClick={onOpen}>
            {form.status === 'CLOSED' ? 'Reopen' : 'Publish'}
          </FormButton>
        )}
      </div>
    </div>
  );
};

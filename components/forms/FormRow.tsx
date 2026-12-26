'use client';

import React from 'react';
import Link from 'next/link';
import { Copy, FileText, Trash2 } from 'lucide-react';
import type { FormDoc } from '@/lib/forms/types';
import { formColour } from '@/lib/forms/colours';
import { answerable } from '@/lib/forms/logic';
import { cn } from '@/lib/core/utils';
import { FORM_STATUS } from './builder/BuilderBar';

const dayFmt = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' });
const ICON = 'relative z-10 grid h-11 w-10 shrink-0 place-items-center rounded-[8px] text-ink-faint transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand';

/** One form in the list: its colour, its name and state, how many have answered, and copy or delete. The row opens it. */
export const FormRow: React.FC<{ form: FormDoc; onCopy: () => void; onDelete: () => void }> = ({ form: f, onCopy, onDelete }) => {
  const status = FORM_STATUS[f.status];
  const google = Boolean(f.settings.googleForm);
  const questions = answerable(f.fields).length;
  return (
    <li className="relative flex items-center gap-3 px-3 py-3 transition-colors hover:bg-surface-sunken sm:gap-4 sm:px-4">
      <span data-form-swatch={formColour(f.settings.colour)} className="grid h-11 w-11 shrink-0 place-items-center rounded-[8px] border border-ink/15 bg-surface text-[#1c130c]">
        <FileText className="h-5 w-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <Link href={`/admin/forms/${f.id}`} className="block truncate text-[0.9375rem] font-semibold text-ink after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-brand">
          {f.title}
        </Link>
        <p className="mt-0.5 flex items-center gap-2 text-[0.8125rem] text-ink-muted nums">
          <span className={cn('shrink-0 rounded-[5px] px-1.5 py-px font-semibold', status.cls)}>{status.text}</span>
          <span className="truncate">
            {google ? 'Opens a Google Form' : `${questions} question${questions === 1 ? '' : 's'}`}
            <span className="hidden sm:inline">, edited {dayFmt.format(new Date(f.updatedAt))}</span>
          </span>
        </p>
      </div>
      {!google && (
        <p className="shrink-0 text-right leading-tight">
          <span className="block font-display text-[1.125rem] font-bold text-ink nums">
            {f.responseCount}
            {f.settings.responseLimit ? <span className="text-[0.8125rem] font-normal text-ink-muted"> of {f.settings.responseLimit}</span> : null}
          </span>
          <span className="block text-[0.75rem] text-ink-muted">{f.responseCount === 1 ? 'response' : 'responses'}</span>
        </p>
      )}
      <div className="flex">
        {f.status !== 'DRAFT' && (
          <button type="button" onClick={onCopy} aria-label={`Copy the link to ${f.title}`} title="Copy link" className={cn(ICON, 'hidden hover:bg-surface-tint hover:text-ink sm:grid')}>
            <Copy className="h-4 w-4" aria-hidden />
          </button>
        )}
        <button type="button" onClick={onDelete} aria-label={`Delete ${f.title}`} title="Delete" className={cn(ICON, 'hover:bg-signal-danger/10 hover:text-signal-danger')}>
          <Trash2 className="h-4 w-4" aria-hidden />
        </button>
      </div>
    </li>
  );
};

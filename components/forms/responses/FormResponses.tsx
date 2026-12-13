'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Download, Inbox, Search, Star } from 'lucide-react';
import type { FormDoc, FormField, FormResponse } from '@/lib/forms/types';
import { answerText, answerable } from '@/lib/forms/logic';
import { listResponses } from '@/lib/forms/client';
import { cn } from '@/lib/core/utils';
import { EmptyState } from '@/components/portal/ui/EmptyState';

type View = 'summary' | 'table';

const dateFmt = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

/** One CSV cell, quoted when it needs to be. */
const cell = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s);

function downloadCsv(form: FormDoc, rows: FormResponse[]) {
  const qs = answerable(form.fields);
  const head = ['Sent', 'Name', 'Email', ...qs.map((q) => q.label)];
  const body = rows.map((r) => [new Date(r.createdAt).toLocaleString('en-IN'), r.name, r.email, ...qs.map((q) => answerText(r.answers[q.id]))]);
  const csv = [head, ...body].map((line) => line.map((v) => cell(String(v ?? ''))).join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
  a.download = `${form.title.replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-').toLowerCase() || 'form'}-responses.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

/** A question's answers at a glance: bars for options, the average for stars and scales, the latest words for text. */
function QuestionSummary({ field, rows }: { field: FormField; rows: FormResponse[] }) {
  const values = rows.map((r) => r.answers[field.id]).filter((v) => v !== undefined && v !== null && v !== '');
  const answered = values.length;

  let content: React.ReactNode;
  if (['choice', 'multi', 'dropdown', 'yesno', 'consent'].includes(field.type)) {
    const counts = new Map<string, number>();
    const opts = field.type === 'yesno' ? ['Yes', 'No'] : field.type === 'consent' ? ['Yes'] : field.options ?? [];
    opts.forEach((o) => counts.set(o, 0));
    values.forEach((v) => (Array.isArray(v) ? v : [answerText(v)]).forEach((o) => counts.set(o, (counts.get(o) ?? 0) + 1)));
    const top = Math.max(1, ...counts.values());
    content = (
      <ul className="space-y-2">
        {[...counts.entries()].map(([opt, n]) => (
          <li key={opt} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1">
            <span className="truncate text-[0.875rem] text-ink">{opt}</span>
            <span className="text-[0.8125rem] text-ink-muted nums">
              {n} · {answered ? Math.round((n / answered) * 100) : 0}%
            </span>
            <span className="col-span-2 h-2 overflow-hidden rounded-full bg-surface-sunken">
              <span className="block h-full rounded-full bg-brand" style={{ width: `${(n / top) * 100}%` }} />
            </span>
          </li>
        ))}
      </ul>
    );
  } else if (field.type === 'rating' || field.type === 'scale' || field.type === 'number') {
    const nums = values.map(Number).filter(Number.isFinite);
    const avg = nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0;
    content = (
      <p className="flex items-baseline gap-2">
        <span className="font-display text-[2rem] font-extrabold text-ink nums">{nums.length ? avg.toFixed(1) : '–'}</span>
        <span className="text-[0.875rem] text-ink-muted">
          average{field.type === 'rating' ? ' of 5' : field.type === 'scale' ? ` on ${field.min ?? 0}–${field.max ?? 10}` : ''}
        </span>
        {field.type === 'rating' && nums.length > 0 && <Star className="h-5 w-5 fill-[#f6b51e] text-[#d99a0b]" aria-hidden />}
      </p>
    );
  } else {
    content = values.length ? (
      <ul className="space-y-1.5">
        {values.slice(0, 5).map((v, i) => (
          <li key={i} className="truncate rounded-[8px] bg-surface-sunken px-3 py-2 text-[0.875rem] text-ink">
            {answerText(v)}
          </li>
        ))}
        {values.length > 5 && <li className="text-[0.8125rem] text-ink-muted">and {values.length - 5} more in the table</li>}
      </ul>
    ) : null;
  }

  return (
    <section className="space-y-3 rounded-[16px] border border-hairline bg-surface-raised p-4 sm:p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-[0.9375rem] font-semibold text-ink">{field.label}</h3>
        <span className="shrink-0 text-[0.8125rem] text-ink-muted nums">{answered} answered</span>
      </div>
      {content ?? <p className="text-[0.875rem] text-ink-faint">No answers yet.</p>}
    </section>
  );
}

/**
 * Everything people sent: a summary of each question, or a table with
 * search, and a CSV for spreadsheets (opens in Excel and Google Sheets, with
 * Indian names and scripts intact).
 */
export const FormResponses: React.FC<{ form: FormDoc }> = ({ form }) => {
  const [rows, setRows] = useState<FormResponse[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<View>('summary');
  const [q, setQ] = useState('');

  useEffect(() => {
    listResponses(form.id).then(setRows).catch((e: Error) => setError(e.message));
  }, [form.id]);

  const qs = answerable(form.fields);
  const shown = useMemo(() => {
    if (!rows) return [];
    const s = q.trim().toLowerCase();
    if (!s) return rows;
    return rows.filter((r) => [r.name, r.email, ...Object.values(r.answers).map(answerText)].some((v) => v.toLowerCase().includes(s)));
  }, [rows, q]);

  if (error) return <EmptyState title="Could not load the responses" description={error} />;
  if (!rows) return <div className="h-40 animate-pulse rounded-[16px] bg-surface-sunken" aria-label="Loading responses" />;
  if (!rows.length)
    return <EmptyState icon={<Inbox />} title="No responses yet" description={form.status === 'DRAFT' ? 'Publish the form and share its link to start collecting.' : 'Share the link; responses appear here as they come in.'} />;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Show" className="inline-flex rounded-[8px] bg-surface-sunken p-0.5">
          {(['summary', 'table'] as View[]).map((v) => (
            <button key={v} role="tab" type="button" aria-selected={view === v} onClick={() => setView(v)} className={cn('h-10 rounded-[6px] px-4 text-[0.875rem] font-semibold capitalize', view === v ? 'bg-surface-raised text-ink shadow-e-1' : 'text-ink-muted hover:text-ink')}>
              {v}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => downloadCsv(form, shown)} className="inline-flex h-10 items-center gap-1.5 rounded-[8px] border border-hairline-strong px-3 text-[0.875rem] font-semibold text-ink hover:bg-surface-sunken">
          <Download className="h-4 w-4" aria-hidden /> Download CSV ({shown.length})
        </button>
      </div>

      {view === 'summary' ? (
        <div className="grid gap-4 lg:grid-cols-2">
          {qs.map((f) => (
            <QuestionSummary key={f.id} field={f} rows={rows} />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          <label className="relative block max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" aria-hidden />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search names, emails, answers" aria-label="Search responses" className="ed-field h-10 pl-9" />
          </label>
          <div className="overflow-x-auto rounded-[16px] border border-hairline bg-surface-raised">
            <table className="w-full min-w-[40rem] text-left text-[0.875rem]">
              <thead className="border-b border-hairline text-[0.8125rem] text-ink-muted">
                <tr>
                  <th className="px-4 py-3 font-semibold">Sent</th>
                  <th className="px-4 py-3 font-semibold">Name</th>
                  {qs.map((f) => (
                    <th key={f.id} className="max-w-[14rem] truncate px-4 py-3 font-semibold">{f.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {shown.map((r) => (
                  <tr key={r.id} className="align-top hover:bg-surface-sunken/60">
                    <td className="whitespace-nowrap px-4 py-3 text-ink-muted nums">{dateFmt.format(new Date(r.createdAt))}</td>
                    <td className="px-4 py-3 font-semibold text-ink">{r.name || r.email || '–'}</td>
                    {qs.map((f) => (
                      <td key={f.id} className="max-w-[14rem] truncate px-4 py-3 text-ink" title={answerText(r.answers[f.id])}>
                        {answerText(r.answers[f.id]) || <span className="text-ink-faint">–</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

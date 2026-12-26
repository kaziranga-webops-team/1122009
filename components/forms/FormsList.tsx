'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ChevronRight, ClipboardList, FilePlus2, Loader2, MessageSquareHeart, PartyPopper, Trash2, Trophy, UserRound } from 'lucide-react';
import type { FormDoc } from '@/lib/forms/types';
import { createForm, deleteForm, listMyForms } from '@/lib/forms/client';
import { DEFAULT_SETTINGS } from '@/lib/forms/logic';
import { FORM_TEMPLATES, templateFields } from '@/lib/forms/templates';
import { cn } from '@/lib/core/utils';
import { useToast } from '@/components/portal/ui/Toast';
import { ConfirmModal } from '@/components/portal/ui/ConfirmModal';
import { AddGoogleForm } from './AddGoogleForm';

const TEMPLATE_ICONS: Record<string, React.ElementType> = { blank: FilePlus2, registration: ClipboardList, member: UserRound, rsvp: PartyPopper, feedback: MessageSquareHeart, submission: Trophy };
const STATUS = {
  DRAFT: { text: 'Draft', cls: 'bg-surface-sunken text-ink-muted' },
  OPEN: { text: 'Open', cls: 'bg-brand/12 text-brand' },
  CLOSED: { text: 'Closed', cls: 'bg-accent/12 text-accent' },
} as const;
const dayFmt = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' });

/**
 * The house's forms: start one from a template in a
 * tap (the most common jobs, ready), add a Google Form by its link, and every form you run as a row with
 * its state and responses, one click into it.
 */
export const FormsList: React.FC = () => {
  const router = useRouter();
  const toast = useToast();
  const highlight = useSearchParams().get('new') === '1';
  const [forms, setForms] = useState<FormDoc[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [making, setMaking] = useState<string | null>(null);
  const [removing, setRemoving] = useState<FormDoc | null>(null);

  useEffect(() => {
    listMyForms().then(setForms).catch((e: Error) => setError(e.message));
  }, []);

  const start = async (templateId: string) => {
    const t = FORM_TEMPLATES.find((x) => x.id === templateId)!;
    setMaking(templateId);
    try {
      const form = await createForm({ title: t.title, description: t.description, status: 'DRAFT', fields: templateFields(templateId), settings: { ...DEFAULT_SETTINGS } });
      router.push(`/admin/forms/${form.id}`);
    } catch (e) {
      toast.error('Could not create the form', (e as Error).message);
      setMaking(null);
    }
  };

  const remove = async () => {
    if (!removing) return;
    try {
      await deleteForm(removing.id);
      setForms((f) => (f ?? []).filter((x) => x.id !== removing.id));
      toast.success('Form deleted', removing.title);
    } catch (e) {
      toast.error('Could not delete', (e as Error).message);
    } finally {
      setRemoving(null);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-title-lg font-extrabold text-ink">Forms</h1>
        <p className="mt-1 text-[0.9375rem] text-ink-muted">Registrations, RSVPs and feedback, made here, with the answers in the portal.</p>
      </div>

      <section aria-labelledby="start-new" className={cn('space-y-3 rounded-[16px] p-1 transition-colors', highlight && 'bg-brand/5')}>
        <h2 id="start-new" className="font-display text-[1.0625rem] font-bold text-ink">Start a new form</h2>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {FORM_TEMPLATES.map((t) => {
            const Icon = TEMPLATE_ICONS[t.id] ?? FilePlus2;
            return (
              <li key={t.id}>
                <button
                  type="button"
                  disabled={Boolean(making)}
                  onClick={() => start(t.id)}
                  className="flex h-full w-full flex-col gap-3 rounded-[16px] border border-hairline bg-surface-raised p-4 text-left transition-colors hover:border-brand/50 hover:bg-brand/5 disabled:opacity-60"
                >
                  <span className="grid h-10 w-10 place-items-center rounded-[8px] bg-brand/10 text-brand">
                    {making === t.id ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <Icon className="h-5 w-5" aria-hidden />}
                  </span>
                  <span>
                    <span className="block text-[0.9375rem] font-semibold text-ink">{t.id === 'blank' ? 'Blank form' : t.title}</span>
                    <span className="block text-[0.8125rem] leading-snug text-ink-muted">{t.blurb}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <AddGoogleForm />

      <section aria-labelledby="your-forms" className="space-y-3">
        <h2 id="your-forms" className="font-display text-[1.0625rem] font-bold text-ink">Your forms</h2>
        {error ? (
          <p className="rounded-[12px] bg-accent/10 p-4 text-[0.9375rem] text-accent">{error}</p>
        ) : !forms ? (
          <div className="space-y-2" aria-label="Loading forms">
            {[0, 1].map((i) => <div key={i} className="h-16 animate-pulse rounded-[12px] bg-surface-sunken" />)}
          </div>
        ) : forms.length === 0 ? (
          <p className="rounded-[12px] bg-surface-sunken p-4 text-[0.9375rem] text-ink-muted">No forms yet. Pick a template above; it takes a minute.</p>
        ) : (
          <ul className="space-y-2">
            {forms.map((f) => (
              <li key={f.id} className="group relative flex items-center gap-3 rounded-[12px] border border-hairline bg-surface-raised p-3 transition-colors hover:border-hairline-strong sm:p-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/admin/forms/${f.id}`} className="truncate text-[0.9375rem] font-semibold text-ink after:absolute after:inset-0 after:content-['']">
                      {f.title}
                    </Link>
                    <span className={cn('rounded-[6px] px-2 py-0.5 text-[0.75rem] font-semibold', STATUS[f.status].cls)}>{STATUS[f.status].text}</span>
                  </div>
                  <p className="mt-0.5 text-[0.8125rem] text-ink-muted nums">
                    {f.settings.googleForm
                      ? 'Opens a Google Form'
                      : `${f.responseCount} response${f.responseCount === 1 ? '' : 's'}${f.settings.responseLimit ? ` of ${f.settings.responseLimit}` : ''} · ${f.fields.length} question${f.fields.length === 1 ? '' : 's'}`}
                    {' '}· edited {dayFmt.format(new Date(f.updatedAt))}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setRemoving(f)}
                  aria-label={`Delete ${f.title}`}
                  className="relative z-10 grid h-11 w-11 place-items-center rounded-[8px] text-ink-faint opacity-100 transition-colors hover:bg-signal-danger/10 hover:text-signal-danger sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                >
                  <Trash2 className="h-4 w-4" aria-hidden />
                </button>
                <ChevronRight className="h-5 w-5 shrink-0 text-ink-faint" aria-hidden />
              </li>
            ))}
          </ul>
        )}
      </section>

      <ConfirmModal
        isOpen={Boolean(removing)}
        onClose={() => setRemoving(null)}
        onConfirm={remove}
        title="Delete this form?"
        message={removing?.settings.googleForm && !removing.responseCount ? `"${removing.title}" is removed from the portal and its link stops working. The Google Form itself stays.` : `"${removing?.title}" and its ${removing?.responseCount ?? 0} responses are removed for good. Download the CSV first if you need them.`}
        confirmText="Delete form"
        cancelText="Keep it"
        variant="danger"
      />
    </div>
  );
};

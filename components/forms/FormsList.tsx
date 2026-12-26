'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { FormDoc, FormStatus } from '@/lib/forms/types';
import { createForm, deleteForm, listMyForms } from '@/lib/forms/client';
import { DEFAULT_SETTINGS } from '@/lib/forms/logic';
import { FORM_TEMPLATES, templateFields } from '@/lib/forms/templates';
import { useToast } from '@/components/portal/ui/Toast';
import { ConfirmModal } from '@/components/portal/ui/ConfirmModal';
import { AdminNavTabs } from '@/components/portal/admin/AdminNavTabs';
import { StatusFilter } from '@/components/portal/ui/StatusFilter';
import { FormRow } from './FormRow';
import { StartForm } from './StartForm';

type Show = FormStatus | 'ALL';

/**
 * The house's forms: ways to start one, then every form you run, with counts
 * by state that filter the list, and one click into each.
 */
export const FormsList: React.FC = () => {
  const router = useRouter();
  const toast = useToast();
  const [forms, setForms] = useState<FormDoc[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [making, setMaking] = useState<string | null>(null);
  const [removing, setRemoving] = useState<FormDoc | null>(null);
  const [show, setShow] = useState<Show>('ALL');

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

  const copy = async (f: FormDoc) => {
    const link = `${window.location.origin}/f/${f.id}`;
    try {
      await navigator.clipboard.writeText(link);
      toast.success('Link copied', f.title);
    } catch {
      toast.error('Could not copy', link);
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

  const count = (s: FormStatus) => (forms ?? []).filter((f) => f.status === s).length;
  const shown = (forms ?? []).filter((f) => show === 'ALL' || f.status === show);

  return (
    <div>
      <AdminNavTabs />
      <div className="space-y-7">
        <h1 className="font-display text-display-sm text-ink">Forms</h1>

        <StartForm making={making} onStart={start} />

        <section aria-labelledby="your-forms" className="space-y-3">
          <h2 id="your-forms" className="font-display text-[1.0625rem] font-bold text-ink">Your forms</h2>
          {error ? (
            <p role="alert" className="rounded-[12px] bg-accent/10 p-4 text-[0.9375rem] text-accent">{error}</p>
          ) : !forms ? (
            <div className="space-y-2" aria-label="Loading forms">
              {[0, 1].map((i) => <div key={i} className="h-16 animate-pulse rounded-[12px] bg-surface-sunken" />)}
            </div>
          ) : forms.length === 0 ? (
            <p className="rounded-[12px] bg-surface-sunken p-4 text-[0.9375rem] text-ink-muted">No forms yet. Start one above; it takes a minute.</p>
          ) : (
            <>
              <StatusFilter<Show>
                label="Show forms by state"
                all="ALL"
                value={show}
                onChange={setShow}
                items={[
                  { value: 'ALL', label: 'All', count: forms.length },
                  { value: 'OPEN', label: 'Open', count: count('OPEN'), dot: 'bg-signal-live' },
                  { value: 'DRAFT', label: 'Drafts', count: count('DRAFT'), dot: 'bg-ink-faint' },
                  { value: 'CLOSED', label: 'Closed', count: count('CLOSED'), dot: 'bg-signal-danger' },
                ]}
              />
              {shown.length ? (
                <ul className="divide-y divide-hairline overflow-hidden rounded-[12px] border border-hairline bg-surface-raised">
                  {shown.map((f) => (
                    <FormRow key={f.id} form={f} onCopy={() => void copy(f)} onDelete={() => setRemoving(f)} />
                  ))}
                </ul>
              ) : (
                <p className="rounded-[12px] bg-surface-sunken p-4 text-[0.9375rem] text-ink-muted">None of your forms are {show === 'DRAFT' ? 'drafts' : show.toLowerCase()} right now.</p>
              )}
            </>
          )}
        </section>
      </div>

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

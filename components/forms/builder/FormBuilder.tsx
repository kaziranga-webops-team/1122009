'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Check, CircleAlert, Copy, ExternalLink, LayoutList, Loader2, Lock, Rows3, Send } from 'lucide-react';
import type { FieldType, FormField } from '@/lib/forms/types';
import { isLayout, newField, newId } from '@/lib/forms/logic';
import { cn } from '@/lib/core/utils';
import { useToast } from '@/components/portal/ui/Toast';
import { EmptyState } from '@/components/portal/ui/EmptyState';
import { GamosaBorder } from '@/components/portal/patterns/Bands';
import { FormButton, FormButtonLink } from '@/components/forms/ui/FormButton';
import { FieldInput } from '@/components/forms/fill/FieldInput';
import { FormResponses } from '@/components/forms/responses/FormResponses';
import { useFormEditor, type SaveState } from './useFormEditor';
import { FieldEditor } from './FieldEditor';
import { AddQuestion } from './AddQuestion';
import { FormSettingsPanel } from './FormSettingsPanel';
import { GoogleFormLink } from './GoogleFormLink';

type Tab = 'questions' | 'settings' | 'responses';

const SAVE_COPY: Record<SaveState, { text: string; icon: React.ElementType; tone: string }> = {
  saved: { text: 'Saved', icon: Check, tone: 'text-ink-muted' },
  saving: { text: 'Saving…', icon: Loader2, tone: 'text-ink-muted' },
  unsaved: { text: 'Editing…', icon: Loader2, tone: 'text-ink-faint' },
  error: { text: 'Not saved', icon: CircleAlert, tone: 'text-accent' },
};

const STATUS_CHIP = {
  DRAFT: 'bg-surface-sunken text-ink-muted',
  OPEN: 'bg-brand/12 text-brand',
  CLOSED: 'bg-accent/12 text-accent',
} as const;
const STATUS_WORDS = { DRAFT: 'Draft', OPEN: 'Taking responses', CLOSED: 'Closed' } as const;

/**
 * Making a form, like writing a page (Tally's way): the title and intro at
 * the top, the questions as a list you edit in place, a wide "Add a
 * question". On a laptop the question being edited is previewed beside the
 * list, exactly as members will see it. Saves by itself. Three tabs:
 * Questions, Settings, Responses.
 */
export const FormBuilder: React.FC<{ formId: string }> = ({ formId }) => {
  const toast = useToast();
  const { form, loading, loadError, state, saveError, update, retry } = useFormEditor(formId);
  const [tab, setTab] = useState<Tab>('questions');
  const [openId, setOpenId] = useState<string | null>(null);

  const numbers = useMemo(() => {
    let n = 0;
    return new Map((form?.fields ?? []).map((f) => [f.id, isLayout(f.type) ? null : ++n]));
  }, [form?.fields]);

  if (loading) return <div className="h-64 animate-pulse rounded-[16px] bg-surface-sunken" aria-label="Loading the form" />;
  if (!form) return <EmptyState title="Form not found" description={loadError ?? ''} />;

  const fields = form.fields;
  const setFields = (next: FormField[]) => update({ fields: next });
  const add = (t: FieldType) => {
    const f = newField(t);
    const i = openId ? fields.findIndex((x) => x.id === openId) + 1 : fields.length;
    const next = [...fields];
    next.splice(i || fields.length, 0, f);
    setFields(next);
    setOpenId(f.id);
  };
  const move = (i: number, dir: -1 | 1) => {
    const next = [...fields];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    setFields(next);
  };
  const link = typeof window !== 'undefined' ? `${window.location.origin}/f/${form.id}` : `/f/${form.id}`;
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link);
      toast.success('Link copied', 'Share it on WhatsApp or anywhere.');
    } catch {
      toast.error('Could not copy', link);
    }
  };
  const google = form.settings.googleForm ?? null;
  const setGoogle = (link: string | null) => update({ settings: { ...form.settings, googleForm: link } }, true);
  // Only a Google Form was ever added: there are no questions to show.
  const onlyGoogle = Boolean(google) && fields.length === 0;
  const publish = () => {
    if (!google && !fields.some((f) => !isLayout(f.type))) {
      toast.error('Add a question first', 'A form needs at least one question to open.');
      return;
    }
    update({ status: 'OPEN' }, true);
    toast.success('Your form is open', 'Copy the link and share it.');
  };

  const save = SAVE_COPY[state];
  const editing = fields.find((f) => f.id === openId) ?? null;

  return (
    <div className="space-y-5">
      {/* Top: back, the state of things, and the one main action. */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/admin/forms" className="inline-flex h-11 items-center gap-1.5 text-[0.875rem] font-semibold text-ink-muted hover:text-ink">
          <ArrowLeft className="h-4 w-4" aria-hidden /> Forms
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <span className={cn('inline-flex items-center gap-1.5 text-[0.8125rem]', save.tone)} aria-live="polite">
            <save.icon className={cn('h-3.5 w-3.5', state === 'saving' && 'animate-spin')} aria-hidden />
            {save.text}
            {state === 'error' && (
              <button type="button" onClick={() => void retry()} className="font-semibold underline" title={saveError ?? ''}>
                Try again
              </button>
            )}
          </span>
          <span className={cn('rounded-[6px] px-2 py-1 text-[0.75rem] font-semibold', STATUS_CHIP[form.status])}>{STATUS_WORDS[form.status]}</span>
          <FormButtonLink href={`/f/${form.id}`} external variant="outline" size="md" icon={ExternalLink}>
            {form.status === 'DRAFT' ? 'Preview' : 'Open form'}
          </FormButtonLink>
          {form.status !== 'DRAFT' && (
            <FormButton variant="outline" size="md" icon={Copy} onClick={copyLink}>
              Copy link
            </FormButton>
          )}
          {form.status === 'OPEN' ? (
            <FormButton variant="outline" size="md" icon={Lock} onClick={() => update({ status: 'CLOSED' }, true)}>
              Close
            </FormButton>
          ) : (
            <FormButton size="md" icon={Send} onClick={publish}>
              {form.status === 'CLOSED' ? 'Reopen' : 'Publish'}
            </FormButton>
          )}
        </div>
      </div>

      {/* The header card, exactly as members see it: edit the words in place. */}
      <div className="overflow-hidden rounded-[16px] border border-hairline bg-surface-raised">
        <GamosaBorder />
        <div className="space-y-2 p-5 sm:p-6">
          <input
            value={form.title}
            onChange={(e) => update({ title: e.target.value })}
            aria-label="Form title"
            placeholder="Untitled form"
            className="kz-serif w-full rounded-[8px] border-0 bg-transparent p-0 text-[2rem] leading-[1.15] text-ink placeholder:text-ink-faint hover:bg-surface-sunken/60 focus:bg-transparent focus:outline-none focus:ring-0 sm:text-[2.5rem]"
          />
          {!onlyGoogle && (
            <textarea
              value={form.description}
              onChange={(e) => update({ description: e.target.value })}
              aria-label="Form intro"
              rows={2}
              placeholder="A line or two people read before they start (optional)"
              className="w-full resize-none rounded-[8px] border-0 bg-transparent p-0 text-[1.0625rem] leading-relaxed text-ink-muted placeholder:text-ink-faint hover:bg-surface-sunken/60 focus:bg-transparent focus:outline-none focus:ring-0"
            />
          )}
        </div>
      </div>

      {google && <GoogleFormLink link={google} canSwitchBack={fields.length > 0} onChange={setGoogle} />}

      {!onlyGoogle && <div role="tablist" aria-label="Form" className="flex gap-1 border-b border-hairline">
        {(['questions', 'settings', 'responses'] as Tab[]).map((t) => (
          <button
            key={t}
            role="tab"
            type="button"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={cn('relative h-11 px-3 text-[0.9375rem] font-semibold capitalize transition-colors', tab === t ? 'text-ink' : 'text-ink-muted hover:text-ink')}
          >
            {t}
            {t === 'responses' && <span className="ml-1.5 text-ink-faint nums">{form.responseCount}</span>}
            {tab === t && <span className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-brand" aria-hidden />}
          </button>
        ))}
      </div>}

      {!onlyGoogle && tab === 'questions' && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:items-start">
          <div className="space-y-2">
            {/* How members see it: one switch, in plain sight (also in Settings). */}
            <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
              <span className="text-[0.875rem] text-ink-muted">Members see the questions</span>
              <div role="radiogroup" aria-label="How members see the questions" className="inline-flex rounded-[8px] bg-surface-sunken p-0.5">
                {([
                  ['page', 'All at once', LayoutList],
                  ['steps', 'One at a time', Rows3],
                ] as const).map(([value, label, Icon]) => {
                  const on = form.settings.layout === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => update({ settings: { ...form.settings, layout: value } })}
                      className={cn('inline-flex h-9 items-center gap-1.5 rounded-[6px] px-3 text-[0.8125rem] font-semibold transition-colors', on ? 'bg-surface-raised text-ink shadow-e-1' : 'text-ink-muted hover:text-ink')}
                    >
                      <Icon className="h-4 w-4" aria-hidden /> {label}
                    </button>
                  );
                })}
              </div>
            </div>
            {fields.length === 0 && <p className="rounded-[12px] bg-surface-sunken p-4 text-[0.9375rem] text-ink-muted">No questions yet. Add the first one below.</p>}
            {fields.map((f, i) => (
              <FieldEditor
                key={f.id}
                field={f}
                index={i}
                number={numbers.get(f.id) ?? null}
                open={openId === f.id}
                earlier={fields.slice(0, i)}
                onOpen={() => setOpenId(f.id)}
                onChange={(nf) => setFields(fields.map((x) => (x.id === f.id ? nf : x)))}
                onMove={(dir) => move(i, dir)}
                onDuplicate={() => {
                  const copy = { ...f, id: newId(), label: f.label ? `${f.label} (copy)` : '' };
                  const next = [...fields];
                  next.splice(i + 1, 0, copy);
                  setFields(next);
                  setOpenId(copy.id);
                }}
                onDelete={() => {
                  setFields(fields.filter((x) => x.id !== f.id).map((x) => (x.showIf?.fieldId === f.id ? { ...x, showIf: null } : x)));
                  if (openId === f.id) setOpenId(null);
                }}
                isFirst={i === 0}
                isLast={i === fields.length - 1}
              />
            ))}
            <AddQuestion onAdd={add} />
          </div>

          {/* Laptop: the question being edited, as members will see it. */}
          <aside className="sticky top-20 hidden rounded-[16px] border border-hairline bg-surface p-5 lg:block" aria-label="Preview">
            <p className="mb-4 text-[0.8125rem] font-semibold text-ink-muted">Preview</p>
            {editing ? (
              <div className="pointer-events-none space-y-4" aria-hidden>
                <p className="text-[1.25rem] font-semibold leading-snug text-ink">
                  {editing.label || 'Untitled question'}
                  {editing.required && <span className="text-accent"> *</span>}
                </p>
                {editing.help && <p className="text-[0.9375rem] text-ink-muted">{editing.help}</p>}
                <FieldInput field={editing} value={undefined} onChange={() => {}} mode={form.settings.layout} />
              </div>
            ) : (
              <p className="text-[0.875rem] text-ink-muted">Open a question to see it here as members will.</p>
            )}
            <div className="mt-5 border-t border-hairline pt-4">
              <FormButtonLink href={`/f/${form.id}`} external variant="outline" size="md" icon={ExternalLink} className="w-full">
                Try the whole form
              </FormButtonLink>
            </div>
          </aside>
        </div>
      )}

      {!onlyGoogle && tab === 'settings' && (
        <div className="space-y-5">
          <FormSettingsPanel settings={form.settings} onChange={(s) => update({ settings: s })} />
          {!google && <GoogleFormLink link={null} canSwitchBack onChange={setGoogle} />}
        </div>
      )}
      {!onlyGoogle && tab === 'responses' && <FormResponses form={form} />}
    </div>
  );
};

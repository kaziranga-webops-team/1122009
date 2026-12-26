'use client';

import React, { useState } from 'react';
import { BarChart3, ListChecks, SlidersHorizontal } from 'lucide-react';
import type { FormSettings } from '@/lib/forms/types';
import { formColour } from '@/lib/forms/colours';
import { answerable, isLayout } from '@/lib/forms/logic';
import { useToast } from '@/components/portal/ui/Toast';
import { EmptyState } from '@/components/portal/ui/EmptyState';
import { TAB_BAR, tabClass, tabIconClass } from '@/components/portal/ui/tabBar';
import { FormResponses } from '@/components/forms/responses/FormResponses';
import { useFormEditor } from './useFormEditor';
import { BuilderBar } from './BuilderBar';
import { FormLook } from './FormLook';
import { FormPreview } from './FormPreview';
import { FormSettingsPanel } from './FormSettingsPanel';
import { GoogleFormLink } from './GoogleFormLink';
import { QuestionList } from './QuestionList';

type Tab = 'questions' | 'responses' | 'settings';
const TABS = [
  ['questions', 'Questions', ListChecks],
  ['responses', 'Responses', BarChart3],
  ['settings', 'Settings', SlidersHorizontal],
] as const;

/** The form's name, written straight on its colour as members will read it. */
const TITLE = 'kz-serif w-full border-0 bg-transparent p-0 text-ink placeholder:text-ink-faint focus:outline-none focus:ring-0 [field-sizing:content] resize-none overflow-hidden';

/**
 * Making a form on the form itself: its name, intro and questions sit on the
 * colour members will see, edited in place, with a small live copy of the
 * whole thing beside it on a laptop. Saves by itself. Three parts: Questions,
 * Responses, Settings. Everything about it (state, link, publish) is in the
 * bar at the top.
 */
export const FormBuilder: React.FC<{ formId: string }> = ({ formId }) => {
  const toast = useToast();
  const { form, loading, loadError, state, saveError, update, retry } = useFormEditor(formId);
  const [tab, setTab] = useState<Tab>('questions');
  const [openId, setOpenId] = useState<string | null>(null);

  if (loading) return <div className="h-64 animate-pulse rounded-[16px] bg-surface-sunken" aria-label="Loading the form" />;
  if (!form) return <EmptyState title="Form not found" description={loadError ?? ''} />;

  const { fields, settings } = form;
  const setSettings = (patch: Partial<FormSettings>, now = false) => update({ settings: { ...settings, ...patch } }, now);
  const google = settings.googleForm ?? null;
  const setGoogle = (googleForm: string | null) => setSettings({ googleForm }, true);
  // Only a Google Form was ever added: there are no questions to show.
  const onlyGoogle = Boolean(google) && fields.length === 0;

  const copyLink = async () => {
    const link = `${window.location.origin}/f/${form.id}`;
    try {
      await navigator.clipboard.writeText(link);
      toast.success('Link copied', 'Share it on WhatsApp or anywhere.');
    } catch {
      toast.error('Could not copy', link);
    }
  };
  const publish = () => {
    if (!google && !fields.some((f) => !isLayout(f.type))) {
      toast.error('Add a question first', 'A form needs at least one question to open.');
      return;
    }
    update({ status: 'OPEN' }, true);
    toast.success('Your form is open', 'Copy the link and share it.');
  };

  const counts: Partial<Record<Tab, number>> = { questions: answerable(fields).length, responses: form.responseCount };

  return (
    <div className="space-y-4 sm:space-y-5">
      <BuilderBar form={form} state={state} saveError={saveError} onRetry={() => void retry()} onCopyLink={copyLink} onOpen={publish} onClose={() => update({ status: 'CLOSED' }, true)} />

      {google && <GoogleFormLink link={google} canSwitchBack={fields.length > 0} onChange={setGoogle} />}

      {onlyGoogle ? (
        <label className="block max-w-xl space-y-1.5">
          <span className="block text-[0.8125rem] font-semibold text-ink-muted">Name in the portal</span>
          <input value={form.title} onChange={(e) => update({ title: e.target.value })} aria-label="Form title" className="ed-field" />
        </label>
      ) : (
        <>
          <div role="tablist" aria-label="Form" className={`${TAB_BAR} sm:w-fit`}>
            {TABS.map(([id, label, Icon]) => {
              const on = tab === id;
              return (
                <button key={id} role="tab" type="button" aria-selected={on} onClick={() => setTab(id)} className={`${tabClass(on)} flex-1 sm:flex-none`}>
                  <Icon className={tabIconClass(on)} aria-hidden /> {label}
                  {counts[id] !== undefined && <span className="font-normal opacity-75 nums">{counts[id]}</span>}
                </button>
              );
            })}
          </div>

          {tab === 'questions' && (
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start">
              <div className="min-w-0 space-y-3">
                <FormLook settings={settings} onChange={setSettings} />
                <div data-form-colour={formColour(settings.colour)} className="rounded-[16px] border border-hairline bg-surface p-2 text-ink transition-colors duration-300 sm:p-5">
                  <div className="space-y-1 px-2 pb-4 pt-2 sm:space-y-1.5 sm:pb-5 sm:pt-3">
                    <textarea
                      rows={1}
                      value={form.title}
                      onChange={(e) => update({ title: e.target.value.replace(/\n/g, ' ') })}
                      aria-label="Form title"
                      placeholder="Untitled form"
                      className={`${TITLE} text-[1.5rem] leading-[1.3] sm:text-[2.25rem]`}
                    />
                    <textarea
                      rows={1}
                      value={form.description}
                      onChange={(e) => update({ description: e.target.value })}
                      aria-label="Form intro"
                      placeholder="A line or two people read before they start (optional)"
                      className="w-full resize-none overflow-hidden border-0 bg-transparent p-0 text-[1rem] leading-normal text-ink sm:text-[1.0625rem] sm:leading-relaxed [field-sizing:content] placeholder:text-ink-muted focus:outline-none focus:ring-0"
                    />
                  </div>
                  <QuestionList fields={fields} onChange={(next) => update({ fields: next })} openId={openId} setOpenId={setOpenId} />
                </div>
              </div>
              <FormPreview form={form} openId={openId} />
            </div>
          )}
          {tab === 'responses' && <FormResponses form={form} />}
          {tab === 'settings' && (
            <div className="max-w-3xl space-y-5">
              <FormSettingsPanel settings={settings} onChange={(s) => update({ settings: s })} />
              {!google && <GoogleFormLink link={null} canSwitchBack onChange={setGoogle} />}
            </div>
          )}
        </>
      )}
    </div>
  );
};

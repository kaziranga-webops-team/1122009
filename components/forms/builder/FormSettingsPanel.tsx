'use client';

import React from 'react';
import { LayoutList, Rows3 } from 'lucide-react';
import type { FormSettings } from '@/lib/forms/types';
import { cn } from '@/lib/core/utils';
import { Switch } from '@/components/forms/ui/Switch';

const LABEL = 'block text-[0.8125rem] font-semibold text-ink-muted';
const CARD = 'space-y-4 rounded-[16px] border border-hairline bg-surface-raised p-4 sm:p-5';

/** "2026-12-16T18:30:00.000Z" ↔ the local value a datetime-local field wants. */
const toLocal = (iso: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

/**
 * How the form behaves, grouped by what people ask: how it looks, who can
 * answer, when it stops, and what they see at the end. Each choice says
 * what it does in one line.
 */
export const FormSettingsPanel: React.FC<{ settings: FormSettings; onChange: (s: FormSettings) => void }> = ({ settings, onChange }) => {
  const set = (patch: Partial<FormSettings>) => onChange({ ...settings, ...patch });
  return (
    <div className="space-y-5">
      <section className={CARD} aria-labelledby="set-look">
        <h2 id="set-look" className="font-display text-[1.0625rem] font-bold text-ink">How it looks</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {([
            ['page', 'All questions at once', 'Like Google Forms: every question in view, one Send. Best for most forms.', LayoutList],
            ['steps', 'One question at a time', 'A playful flow for short forms of a few questions.', Rows3],
          ] as const).map(([value, title, line, Icon]) => {
            const on = settings.layout === value;
            return (
              <button
                key={value}
                type="button"
                aria-pressed={on}
                onClick={() => set({ layout: value })}
                className={cn('flex items-start gap-3 rounded-[12px] border p-3 text-left transition-colors', on ? 'border-brand bg-brand/10' : 'border-hairline hover:border-hairline-strong')}
              >
                <Icon className={cn('mt-0.5 h-5 w-5 shrink-0', on ? 'text-brand' : 'text-ink-faint')} aria-hidden />
                <span>
                  <span className="block text-[0.9375rem] font-semibold text-ink">{title}</span>
                  <span className="block text-[0.8125rem] text-ink-muted">{line}</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <section className={CARD} aria-labelledby="set-who">
        <h2 id="set-who" className="font-display text-[1.0625rem] font-bold text-ink">Who can answer</h2>
        <div className="divide-y divide-hairline">
          <Switch
            className="py-2"
            checked={settings.requireSignIn}
            onChange={(v) => set({ requireSignIn: v, oneResponsePerPerson: v ? settings.oneResponsePerPerson : false })}
            label="Members only"
            description="People sign in to the portal first. Their name and email fill in by themselves."
          />
          <Switch
            className="py-2"
            checked={settings.oneResponsePerPerson}
            onChange={(v) => set({ oneResponsePerPerson: v })}
            disabled={!settings.requireSignIn}
            label="One response each"
            description={settings.requireSignIn ? 'Nobody can sign up twice.' : 'Needs "Members only", so we know who is who.'}
          />
        </div>
      </section>

      <section className={CARD} aria-labelledby="set-stop">
        <h2 id="set-stop" className="font-display text-[1.0625rem] font-bold text-ink">When it stops</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1.5">
            <span className={LABEL}>Closes on <span className="font-normal text-ink-faint">(optional)</span></span>
            <input type="datetime-local" value={toLocal(settings.closesAt)} onChange={(e) => set({ closesAt: e.target.value ? new Date(e.target.value).toISOString() : null })} className="ed-field h-10" />
          </label>
          <label className="space-y-1.5">
            <span className={LABEL}>Most responses <span className="font-normal text-ink-faint">(optional)</span></span>
            <input type="number" min={1} value={settings.responseLimit ?? ''} onChange={(e) => set({ responseLimit: e.target.value ? Number(e.target.value) : null })} placeholder="No limit" className="ed-field h-10" />
          </label>
        </div>
        <p className="text-[0.8125rem] text-ink-muted">After either, the form shows a polite note instead of the questions.</p>
      </section>

      <section className={CARD} aria-labelledby="set-end">
        <h2 id="set-end" className="font-display text-[1.0625rem] font-bold text-ink">The end screen</h2>
        <label className="block space-y-1.5">
          <span className={LABEL}>Title</span>
          <input value={settings.thankYouTitle} maxLength={120} onChange={(e) => set({ thankYouTitle: e.target.value })} className="ed-field h-10" />
        </label>
        <label className="block space-y-1.5">
          <span className={LABEL}>Message</span>
          <textarea rows={3} value={settings.thankYouMessage} maxLength={600} onChange={(e) => set({ thankYouMessage: e.target.value })} className="ed-field resize-none" />
        </label>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <label className="space-y-1.5">
            <span className={LABEL}>Button words <span className="font-normal text-ink-faint">(optional)</span></span>
            <input value={settings.thankYouLink?.label ?? ''} onChange={(e) => set({ thankYouLink: { label: e.target.value, url: settings.thankYouLink?.url ?? '' } })} placeholder="Join the WhatsApp group" className="ed-field h-10" />
          </label>
          <label className="space-y-1.5">
            <span className={LABEL}>Button link</span>
            <input type="url" value={settings.thankYouLink?.url ?? ''} onChange={(e) => set({ thankYouLink: { label: settings.thankYouLink?.label ?? '', url: e.target.value } })} placeholder="https://" className="ed-field h-10" />
          </label>
        </div>
      </section>
    </div>
  );
};

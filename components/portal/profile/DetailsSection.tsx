'use client';

import React from 'react';
import { Check, Lock } from 'lucide-react';
import type { UserProfile } from '@/types/portal';
import type { Region } from '@/lib/portal/regions';
import { Button } from '@/components/portal/ui/Button';
import { currentProgramme, PROGRAMMES } from '@/lib/portal/programmes';
import { LEVELS } from './constants';
import { withCurrent } from './utils';

interface DetailsSectionProps {
  user: UserProfile;
  regionName: Region | '';
  filled: number;
  phone: string;
  setPhone: (value: string) => void;
  level: string;
  setLevel: (value: string) => void;
  programme: string;
  setProgramme: (value: string) => void;
  saving: boolean;
  changed: boolean;
  onSave: (e: React.FormEvent) => void;
  onUndo: () => void;
}

/** Your details: the locked house allocation, and the three details that fill in event registrations. */
export function DetailsSection({
  user,
  regionName,
  filled,
  phone,
  setPhone,
  level,
  setLevel,
  programme,
  setProgramme,
  saving,
  changed,
  onSave,
  onUndo,
}: DetailsSectionProps) {
  const firstName = user.name?.trim().split(/\s+/)[0] || 'there';

  return (
    <section aria-labelledby="details" className="rounded-[22px] border border-hairline bg-surface-raised p-5 shadow-e-1 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="details" className="text-[1.0625rem] font-semibold text-ink">
          Your details
        </h2>
        <span className={`text-[0.875rem] ${filled === 3 ? 'text-signal-live' : 'text-ink-muted'}`}>
          {filled === 3 ? (
            <span className="inline-flex items-center gap-1">
              <Check className="h-4 w-4" aria-hidden /> All set
            </span>
          ) : (
            `${filled} of 3 filled`
          )}
        </span>
      </div>
      <p className="mt-1 text-[0.875rem] text-ink-muted">Event registration forms fill these in for you, {firstName}.</p>
      {filled < 3 && (
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-sunken" aria-hidden>
          <div className="h-full rounded-full bg-brand transition-[width] duration-500" style={{ width: `${(filled / 3) * 100}%` }} />
        </div>
      )}

      {/* Locked house allocation details from the official Google Sheet */}
      <div className="mt-5 rounded-2xl border border-hairline bg-surface-sunken/70 p-4">
        <div className="flex items-center gap-2 text-[0.8125rem] font-semibold text-ink-muted">
          <Lock className="h-3.5 w-3.5 shrink-0 text-ink-faint" aria-hidden />
          <span>Synced from the house allocation sheet — cannot be changed</span>
        </div>
        <dl className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="min-w-0">
            <dt className="text-[0.75rem] text-ink-faint">House</dt>
            <dd className="mt-0.5 truncate text-[0.9375rem] font-semibold text-ink">{user.house || 'Kaziranga House'}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-[0.75rem] text-ink-faint">Term</dt>
            <dd className="mt-0.5 truncate text-[0.9375rem] font-semibold text-ink">{user.term || '—'}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-[0.75rem] text-ink-faint">Region</dt>
            <dd className="mt-0.5 truncate text-[0.9375rem] font-semibold text-ink">{user.allocatedRegion || regionName || user.region || '—'}</dd>
          </div>
        </dl>
      </div>

      <form onSubmit={onSave} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="pf-phone" className="block text-[0.875rem] font-medium text-ink">
            WhatsApp number
          </label>
          <input
            id="pf-phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="10-digit mobile number"
            className="ed-field"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="pf-level" className="block text-[0.875rem] font-medium text-ink">
            Level
          </label>
          <select id="pf-level" value={level} onChange={(e) => setLevel(e.target.value)} className="ed-field ed-select">
            <option value="">Choose your level</option>
            {withCurrent(LEVELS, user.level || '', level).map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <label htmlFor="pf-programme" className="block text-[0.875rem] font-medium text-ink">
            Programme
          </label>
          <select id="pf-programme" value={programme} onChange={(e) => setProgramme(e.target.value)} className="ed-field ed-select">
            <option value="">Choose your programme</option>
            {withCurrent(PROGRAMMES, currentProgramme(user.programme), programme).map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1 sm:col-span-2">
          <Button type="submit" variant="primary" isLoading={saving} disabled={!changed}>
            Save details
          </Button>
          {changed && (
            <Button type="button" variant="ghost" onClick={onUndo}>
              Undo changes
            </Button>
          )}
        </div>
      </form>
    </section>
  );
}

'use client';

import type { UserProfile } from '@/types/portal';
import { Lock } from 'lucide-react';
import type { RegistrationFormState } from './types';

interface ProfileFieldsProps {
  form: RegistrationFormState;
  user: UserProfile;
}

/** WhatsApp number, region (locked), level and programme, pre-filled from the profile. */
export function ProfileFields({ form, user }: ProfileFieldsProps) {
  const {
    phone, setPhone,
    region,
    level, setLevel,
    programme, setProgramme,
    availableLevels, availableProgrammes,
    isProfileModified,
  } = form;

  return (
    <div className="space-y-3 pt-2">
      {/* Phone Number Field */}
      <div>
        <label className="block text-caption font-bold text-ink mb-1.5">
          WhatsApp Number <span className="text-signal-danger">*</span>
        </label>
        <input
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          required
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="98765 43210"
          className="ed-field"
        />
      </div>

      {/* Region (locked to house allocation sheet) */}
      <div>
        <label className="flex items-center gap-1.5 text-caption font-bold text-ink mb-1">
          <span>Region</span>
          <Lock className="w-3 h-3 text-ink-faint" aria-hidden />
        </label>
        <div className="ed-field flex items-center justify-between gap-2 bg-surface-sunken text-ink-muted cursor-not-allowed">
          <span className="truncate font-medium text-ink">{user.allocatedRegion || region || '—'}</span>
          <span className="text-micro text-ink-faint shrink-0">From the house list</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {/* Level */}
        <div>
          <label className="block text-caption font-bold text-ink mb-1">
            Academic Level <span className="text-signal-danger">*</span>
          </label>
          <select
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            className="ed-field ed-select"
            required
          >
            <option value="" disabled>Select Academic Level</option>
            {availableLevels.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
        </div>

        {/* Programme */}
        <div>
          <label className="block text-caption font-bold text-ink mb-1">
            Programme <span className="text-signal-danger">*</span>
          </label>
          <select
            value={programme}
            onChange={(e) => setProgramme(e.target.value)}
            className="ed-field ed-select"
            required
          >
            <option value="" disabled>Select Programme</option>
            {availableProgrammes.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Dynamic Profile Sync Status Message */}
      <div className="pt-0.5">
        {isProfileModified ? (
          <p className="text-caption text-signal-warn font-medium flex items-center gap-1.5 animate-in fade-in duration-150">
            <span className="w-1.5 h-1.5 rounded-full bg-signal-warn shrink-0 animate-pulse" />
            <span>Will be updated in your profile after registration</span>
          </p>
        ) : (
          <p className="text-caption text-ink-faint flex items-center gap-1.5 animate-in fade-in duration-150">
            <span className="w-1.5 h-1.5 rounded-full bg-signal-live shrink-0" />
            <span>As per your current profile</span>
          </p>
        )}
      </div>
    </div>
  );
}

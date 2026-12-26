'use client';

import { useId } from 'react';
import type { UserProfile } from '@/types/portal';
import { MapPin } from 'lucide-react';
import { ProfileIcon } from '@/components/portal/layout/ProfileIcon';
import { ChoiceGroup, ChoiceTile, FieldLabel } from './fields';
import type { RegistrationFormState } from './types';

interface ProfileFieldsProps {
  form: RegistrationFormState;
  user: UserProfile;
}

/**
 * Who is registering, then what can be changed: number, level and programme,
 * pre-filled from the profile. The region comes from the house list and cannot
 * be changed here, so it is written beside the name instead of looking like a
 * field that does not work.
 */
export function ProfileFields({ form, user }: ProfileFieldsProps) {
  const { phone, setPhone, region, level, setLevel, programme, setProgramme, availableLevels, availableProgrammes, isProfileModified } = form;
  const id = useId();

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3.5 rounded-[12px] bg-surface-sunken p-3.5">
        <ProfileIcon src={user.avatarUrl} name={user.name} className="h-12 w-12 text-[1.25rem]" />
        <div className="min-w-0 flex-1 leading-snug">
          <p className="truncate text-[1.0625rem] font-bold text-ink">{user.name}</p>
          <p className="truncate text-[0.875rem] text-ink-muted">{user.email}</p>
          <p className="mt-1 flex items-center gap-1.5 text-[0.875rem] text-ink-muted" title="Your region comes from the house list">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-brand" aria-hidden />
            <span className="truncate">{user.allocatedRegion || region || 'Region missing from the house list'}</span>
          </p>
        </div>
      </div>

      <div>
        <FieldLabel htmlFor={`${id}-phone`} required>
          WhatsApp number
        </FieldLabel>
        <input
          id={`${id}-phone`}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          required
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="98765 43210"
          className="ed-field ed-field--roomy"
        />
      </div>

      <ChoiceGroup legend="Academic level" required className={`grid gap-2 ${availableLevels.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {availableLevels.map((l) => (
          <ChoiceTile key={l} name={`${id}-level`} required checked={level === l} onPick={() => setLevel(l)}>
            {l}
          </ChoiceTile>
        ))}
      </ChoiceGroup>

      <div>
        <FieldLabel htmlFor={`${id}-programme`} required>
          Programme
        </FieldLabel>
        <select id={`${id}-programme`} value={programme} onChange={(e) => setProgramme(e.target.value)} className="ed-field ed-field--roomy ed-select" required>
          <option value="" disabled>
            Choose your programme
          </option>
          {availableProgrammes.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <p className="mt-2 text-[0.875rem] text-ink-muted" aria-live="polite">
          {isProfileModified ? 'We’ll save these changes to your profile too.' : 'Filled in from your profile.'}
        </p>
      </div>
    </div>
  );
}

'use client';

import { currentProgramme } from '@/lib/portal/programmes';
import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/portal/ui/Toast';
import { userProfileSchema } from '@/lib/portal/utils/schemas';
import { ConfirmModal } from '@/components/portal/ui/ConfirmModal';
import { toRegion } from '@/lib/portal/regions';
import { personSlug } from '@/lib/council/council';
import { PublicProfileForm } from '@/components/portal/home/PublicProfileForm';
import { ContributorPhoto } from '@/components/portal/home/ContributorPhoto';
import { useCouncilSeat } from './useCouncilSeat';
import { useProfileDetails } from './useProfileDetails';
import { useProfileEvents } from './useProfileEvents';
import { ProfileHero } from './ProfileHero';
import { DetailsSection } from './DetailsSection';
import { YourEventsSection } from './YourEventsSection';
import { AccountSection } from './AccountSection';

/**
 * Your profile: your region's poster as the cover, who you are on it, the
 * four details that fill in event sign-ups for you, the events you joined,
 * and your account. Nothing else.
 */
export function Profile() {
  const { user, updateProfile, logout } = useAuth();
  const toast = useToast();

  const seat = useCouncilSeat(user?.email);
  const { phone, setPhone, level, setLevel, programme, setProgramme, filled } = useProfileDetails(user);
  const [saving, setSaving] = useState(false);

  const { registrations, events, loadingRegs } = useProfileEvents(user?.uid);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  if (!user) return null;

  const changed =
    phone !== (user.phone || '') ||
    level !== (user.level || '') ||
    programme !== currentProgramme(user.programme);

  const regionName = toRegion(user.region);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      // Saving the level here counts as this term's confirmation.
      await updateProfile({ ...userProfileSchema.parse({ phone, level, programme }), levelConfirmedAt: new Date().toISOString() });
      toast.success('Details saved', 'Event registrations will use them.');
    } catch (err: any) {
      toast.error('Not saved', err?.issues?.[0]?.message || err?.message || 'Check the details and try again.');
    } finally {
      setSaving(false);
    }
  };

  const undo = () => {
    setPhone(user.phone || '');
    setLevel(user.level || '');
    setProgramme(currentProgramme(user.programme));
  };

  const signOut = async () => {
    setSigningOut(true);
    try {
      await logout();
    } finally {
      setSigningOut(false);
      setConfirmSignOut(false);
    }
  };

  const active = registrations.filter((r) => r.status !== 'CANCELLED').length;

  return (
    <div className="space-y-6 pb-12">
      {/* ─── You: the member pass beside your name, painted in your region's folk art ─── */}
      <ProfileHero user={user} seat={seat} regionName={regionName} loadingRegs={loadingRegs} active={active} />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        {/* ─── Your details ─── */}
        <DetailsSection
          user={user}
          regionName={regionName}
          filled={filled}
          phone={phone}
          setPhone={setPhone}
          level={level}
          setLevel={setLevel}
          programme={programme}
          setProgramme={setProgramme}
          saving={saving}
          changed={changed}
          onSave={save}
          onUndo={undo}
        />

        <div className="space-y-6 lg:col-span-1">
          {/* ─── Your events ─── */}
          <YourEventsSection registrations={registrations} events={events} loadingRegs={loadingRegs} active={active} />

          {/* ─── Account ─── */}
          <AccountSection user={user} onSignOut={() => setConfirmSignOut(true)} />
        </div>
      </div>

      <ContributorPhoto />
      <PublicProfileForm councilSlug={seat ? personSlug(String(seat.Name || '')) : null} />

      <ConfirmModal
        isOpen={confirmSignOut}
        onClose={() => setConfirmSignOut(false)}
        onConfirm={signOut}
        title="Sign out?"
        message="You'll need your IIT Madras Google account to sign back in."
        confirmText="Sign out"
        cancelText="Stay signed in"
        variant="warning"
        isLoading={signingOut}
      />
    </div>
  );
}

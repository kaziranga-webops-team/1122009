'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Modal } from '@/components/portal/ui/Modal';
import { Button } from '@/components/portal/ui/Button';
import { Input, Select } from '@/components/portal/ui/Field';
import { useToast } from '@/components/portal/ui/Toast';
import { LEVELS, isLevel } from '@/lib/study/subjects';

/** The name a new profile gets when Google does not give one. */
const PLACEHOLDER_NAME = 'Kaziranga Student';
const LATER_KEY = 'kz-details-later';
/** A term is four months: the level is confirmed again after about that long. */
const TERM_MS = 120 * 24 * 60 * 60 * 1000;

/**
 * On first sign-in (or at the start of a new term), ask only for what the
 * house sheet cannot supply: the display name (if missing) and academic level.
 * House, term and region come directly from the allocation sheet.
 */
export const WelcomeDetails: React.FC = () => {
  const { user, viewAs, updateProfile } = useAuth();
  const toast = useToast();
  const [name, setName] = useState('');
  const [level, setLevel] = useState('');
  const [saving, setSaving] = useState(false);
  const [later, setLater] = useState(true);

  const missingName = !user?.name?.trim() || user.name.trim() === PLACEHOLDER_NAME;
  // The level goes on event registrations, and it changes as members move
  // on, so it is asked for once a term.
  const confirmed = Date.parse(user?.levelConfirmedAt || '');
  const levelDue = !isLevel(user?.level) || !Number.isFinite(confirmed) || Date.now() - confirmed > TERM_MS;
  const onlyLevel = !missingName;
  const needed = Boolean(user) && !viewAs && (missingName || levelDue);

  useEffect(() => {
    try {
      setLater(sessionStorage.getItem(LATER_KEY) === '1');
    } catch {
      setLater(false);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    setName(user.name?.trim() === PLACEHOLDER_NAME ? '' : user.name || '');
    setLevel(isLevel(user.level) ? user.level : '');
  }, [user?.uid]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!needed || later) return null;

  const close = () => {
    try {
      sessionStorage.setItem(LATER_KEY, '1');
    } catch {
      // ignore
    }
    setLater(true);
  };

  const save = async () => {
    if ((!onlyLevel && !name.trim()) || !level) return;
    setSaving(true);
    try {
      await updateProfile({
        ...(onlyLevel ? {} : { name: name.trim().replace(/\s+/g, ' ') }),
        level,
        levelConfirmedAt: new Date().toISOString(),
      });
      toast.success('Thanks!', 'Your details are saved.');
    } catch (e) {
      toast.error('Could not save', (e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen
      onClose={close}
      title={onlyLevel ? 'A new term' : 'Welcome to the portal'}
      subtitle={onlyLevel ? 'Which level are you at this term? It keeps your event registrations right.' : 'A few quick things before you start.'}
      footer={
        <>
          <Button variant="ghost" onClick={close} disabled={saving}>
            Later
          </Button>
          <Button onClick={() => void save()} disabled={saving || (!onlyLevel && !name.trim()) || !level}>
            {saving ? 'Saving…' : 'Save'}
          </Button>
        </>
      }
    >
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        {!onlyLevel && (
          <Input
            label="Your name"
            hint="As it should appear on registrations and certificates."
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            required
          />
        )}
        <Select
          label="Your level this term"
          hint="Shown on your event registrations. We ask again next term."
          value={level}
          onChange={(e) => setLevel(e.target.value)}
          required
        >
          <option value="">Choose your level…</option>
          {LEVELS.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </Select>
      </form>
    </Modal>
  );
};

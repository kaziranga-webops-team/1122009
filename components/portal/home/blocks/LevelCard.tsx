'use client';

import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Input } from '@/components/portal/ui/Field';
import { useToast } from '@/components/portal/ui/Toast';
import { LEVELS, isLevel, type Level } from '@/lib/study/subjects';
import { cn } from '@/lib/core/utils';

/** The name a new profile gets when Google does not give one. */
const PLACEHOLDER_NAME = 'Kaziranga Student';
const LATER_KEY = 'kz-details-later';
/** A term is four months: the level is confirmed again after about that long. */
const TERM_MS = 120 * 24 * 60 * 60 * 1000;

/**
 * The one thing the house list cannot tell us: which level you are at. A card
 * on Home rather than a pop-up over it, so the portal opens straight away;
 * one tap on a level saves it. It comes back once a term, and event
 * registration asks anyway if it was skipped. A name is asked for only when
 * Google did not give one. House, term and region come from the house list.
 */
export const LevelCard: React.FC = () => {
  const { user, viewAs, updateProfile } = useAuth();
  const toast = useToast();
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [saving, setSaving] = useState<Level | null>(null);
  // Hidden until the browser says whether it was put off this visit.
  const [later, setLater] = useState(true);

  useEffect(() => {
    try {
      setLater(sessionStorage.getItem(LATER_KEY) === '1');
    } catch {
      setLater(false);
    }
  }, []);

  if (!user || viewAs || later) return null;

  const missingName = !user.name?.trim() || user.name.trim() === PLACEHOLDER_NAME;
  const confirmed = Date.parse(user.levelConfirmedAt || '');
  const current = isLevel(user.level) ? user.level : null;
  const levelDue = !current || !Number.isFinite(confirmed) || Date.now() - confirmed > TERM_MS;
  if (!missingName && !levelDue) return null;

  const putOff = () => {
    try {
      sessionStorage.setItem(LATER_KEY, '1');
    } catch {
      // ignore
    }
    setLater(true);
  };

  const save = async (level: Level) => {
    const typed = name.trim().replace(/\s+/g, ' ');
    if (missingName && !typed) {
      setNameError('Write your name first.');
      return;
    }
    setSaving(level);
    try {
      await updateProfile({ ...(missingName ? { name: typed } : {}), level, levelConfirmedAt: new Date().toISOString() });
      toast.success(`Saved: ${level}`, 'You can change it any time in your profile.');
    } catch {
      toast.error('Not saved', 'Check your connection and tap your level again.');
    } finally {
      setSaving(null);
    }
  };

  return (
    <section aria-labelledby="level-card" className="relative rounded-[16px] border border-hairline bg-surface-raised p-4 sm:p-5 lg:grid lg:grid-cols-[minmax(0,1fr)_26rem] lg:items-center lg:gap-x-6 lg:py-4 lg:pr-14">
      <button
        type="button"
        onClick={putOff}
        aria-label="Ask me later"
        title="Ask me later"
        className="absolute right-1.5 top-1.5 grid h-11 w-11 place-items-center rounded-[10px] text-ink-muted hover:bg-surface-sunken hover:text-ink"
      >
        <X className="h-4 w-4" aria-hidden />
      </button>
      <div>
        <h2 id="level-card" className="pr-10 font-display text-[1.0625rem] font-bold text-ink">
          {missingName ? 'Your name and level' : current ? `Still at ${current} level?` : 'Which level are you at?'}
        </h2>
        <p className="mt-0.5 pr-10 text-[0.875rem] text-ink-muted">
          {current && !missingName ? 'Tap your level for this term. It fills in your event registrations.' : 'It fills in your event registrations, so you type it once.'}
        </p>

        {missingName && (
          <Input
            containerClassName="mt-3 max-w-sm"
            label="Your name"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setNameError(null);
            }}
            error={nameError}
            autoComplete="name"
          />
        )}
      </div>

      <div role="group" aria-labelledby="level-card" className="mt-3 grid grid-cols-3 gap-2 sm:max-w-md lg:mt-0">
        {LEVELS.map((l) => (
          <button
            key={l}
            type="button"
            onClick={() => void save(l)}
            disabled={saving !== null}
            aria-busy={saving === l || undefined}
            className={cn(
              'h-11 rounded-[8px] border px-2 text-[0.875rem] font-semibold transition-colors disabled:cursor-wait',
              saving === l || (!saving && l === current)
                ? 'border-brand bg-brand/10 text-brand'
                : 'border-hairline-strong text-ink hover:border-brand/60 hover:bg-surface-sunken'
            )}
          >
            {saving === l ? 'Saving…' : l}
          </button>
        ))}
      </div>
    </section>
  );
};

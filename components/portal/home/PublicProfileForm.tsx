'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { isMockMode } from '@/lib/core/mode';
import { accessToken } from '@/lib/supabase/browser';
import { Button } from '@/components/portal/ui/Button';
import { useToast } from '@/components/portal/ui/Toast';
import { PROFILE_LIMITS, type PublicProfile } from '@/lib/portal/publicProfile';

const MOCK_KEY = 'kazi_public_profile';

async function call(method: 'GET' | 'PUT', body?: unknown): Promise<PublicProfile> {
  if (isMockMode) {
    if (method === 'PUT') localStorage.setItem(MOCK_KEY, JSON.stringify(body));
    return JSON.parse(localStorage.getItem(MOCK_KEY) || '{}');
  }
  const token = await accessToken();
  if (!token) throw new Error('You are signed out. Sign in again to save.');
  const res = await fetch('/api/portal/profile/public', {
    method,
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = (await res.json().catch(() => ({}))) as { profile?: PublicProfile; error?: string };
  if (!res.ok) throw new Error(data.error || 'Could not save. Please try again.');
  return data.profile ?? {};
}

/**
 * "Your public profile": what anyone sees about you. Council members get a
 * page of their own at /council/<name>; this is what fills it.
 */
export function PublicProfileForm({ councilSlug }: { councilSlug?: string | null }) {
  const toast = useToast();
  const [p, setP] = useState<PublicProfile>({ showEmail: true });
  const [skills, setSkills] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    call('GET')
      .then((v) => {
        setP({ showEmail: true, ...v });
        setSkills((v.skills ?? []).join(', '));
      })
      .catch(() => {});
  }, []);

  const set = (k: keyof PublicProfile) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setP((x) => ({ ...x, [k]: e.target.value }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const saved = await call('PUT', { ...p, skills: skills.split(',').map((s) => s.trim()).filter(Boolean) });
      setP((x) => ({ ...x, ...saved }));
      toast.success('Profile saved', councilSlug ? 'Your profile on the council page shows it within a few minutes.' : 'Saved to your profile.');
    } catch (err) {
      toast.error('Not saved', (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const field = 'ed-field';
  const label = 'block text-[0.875rem] font-medium text-ink';

  return (
    <section aria-labelledby="public-profile" className="rounded-[22px] border border-hairline bg-surface-raised p-5 shadow-e-1 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="public-profile" className="text-[1.0625rem] font-semibold text-ink">
          Your public profile
        </h2>
        {councilSlug && (
          <Link href={`/council?person=${councilSlug}`} target="_blank" className="inline-flex items-center gap-1 text-[0.875rem] font-semibold text-brand hover:underline">
            See your profile <ArrowUpRight className="h-4 w-4" aria-hidden />
          </Link>
        )}
      </div>
      <p className="mt-1 text-[0.875rem] text-ink-muted">
        {councilSlug ? 'Anyone can open this from your card on the council page, signed in or not.' : "Tell the house a little about yourself. Council members' cards show it to everyone."}
      </p>

      <form onSubmit={save} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2">
          <label htmlFor="pp-headline" className={label}>One line about you</label>
          <input id="pp-headline" value={p.headline ?? ''} maxLength={PROFILE_LIMITS.headline} onChange={set('headline')} placeholder="Data science, Diploma level, plays chess on weekends" className={field} />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <div className="flex items-baseline justify-between">
            <label htmlFor="pp-about" className={label}>About you</label>
            <span className="text-[0.75rem] text-ink-faint nums">{(p.about ?? '').length}/{PROFILE_LIMITS.about}</span>
          </div>
          <textarea id="pp-about" rows={4} value={p.about ?? ''} maxLength={PROFILE_LIMITS.about} onChange={set('about')} placeholder="What you do for the house, what you're into, what people can ask you about." className={field} />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <label htmlFor="pp-skills" className={label}>
            Good at <span className="font-normal text-ink-faint">(separate with commas, up to {PROFILE_LIMITS.skills})</span>
          </label>
          <input id="pp-skills" value={skills} onChange={(e) => setSkills(e.target.value)} placeholder="Python, public speaking, design" className={field} />
        </div>
        {(
          [
            ['linkedin', 'LinkedIn', 'https://linkedin.com/in/…'],
            ['github', 'GitHub', 'https://github.com/…'],
            ['instagram', 'Instagram', 'https://instagram.com/…'],
            ['website', 'Website or portfolio', 'https://…'],
          ] as const
        ).map(([k, l, ph]) => (
          <div key={k} className="space-y-1.5">
            <label htmlFor={`pp-${k}`} className={label}>{l}</label>
            <input id={`pp-${k}`} type="url" inputMode="url" value={(p[k] as string) ?? ''} onChange={set(k)} placeholder={ph} className={field} />
          </div>
        ))}
        {councilSlug && (
          <fieldset className="space-y-2 sm:col-span-2">
            <legend className={`${label} mb-1`}>On your public page</legend>
            {(
              [
                ['showEmail', 'Show my email'],
                ['showPhone', 'Show my WhatsApp number'],
              ] as const
            ).map(([k, l]) => (
              <label key={k} className="flex min-h-11 cursor-pointer items-center gap-3 text-[0.9375rem] text-ink">
                <input type="checkbox" checked={Boolean(p[k])} onChange={(e) => setP((x) => ({ ...x, [k]: e.target.checked }))} className="h-5 w-5 accent-[rgb(var(--brand))]" />
                {l}
              </label>
            ))}
          </fieldset>
        )}
        <div className="sm:col-span-2">
          <Button type="submit" variant="primary" isLoading={saving}>
            Save profile
          </Button>
        </div>
      </form>
    </section>
  );
}

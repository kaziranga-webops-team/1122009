'use client';
export const dynamic = 'force-dynamic';

import React, { useCallback, useEffect, useState } from 'react';
import { ExternalLink, Trash2 } from 'lucide-react';
import { AdminNavTabs } from '@/components/portal/admin/AdminNavTabs';
import { SectionHeading } from '@/components/portal/ui/Section';
import { Card } from '@/components/portal/ui/Card';
import { Button } from '@/components/portal/ui/Button';
import { EmptyState } from '@/components/portal/ui/EmptyState';
import { useToast } from '@/components/portal/ui/Toast';
import { authedFetch } from '@/lib/portal/authedFetch';
import { CONTRIBUTOR_LIMITS, type Contributor } from '@/lib/portal/contributors';

const thisTenure = () => {
  const d = new Date();
  const y = d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1;
  return `${y}-${String((y + 1) % 100).padStart(2, '0')}`;
};

/**
 * Contributors: members who help the house from outside the council (events,
 * flagship wins, guiding people, sessions). Add them here; with their email
 * they can add their own photo from their profile.
 */
export default function ContributorsAdminPage() {
  const toast = useToast();
  const [list, setList] = useState<Contributor[] | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [contribution, setContribution] = useState('');
  const [tenure, setTenure] = useState(thisTenure());
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    authedFetch<{ contributors: Contributor[] }>('/api/portal/contributors')
      .then((d) => setList(d.contributors))
      .catch((e) => {
        setList([]);
        toast.error('Could not load the list', (e as Error).message);
      });
  }, [toast]);

  useEffect(() => load(), [load]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await authedFetch('/api/portal/contributors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, contribution, tenure }),
      });
      toast.success('Added', `${name} is on the contributors page. It updates within a few minutes.`);
      setName('');
      setEmail('');
      setContribution('');
      load();
    } catch (err) {
      toast.error('Not added', (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (c: Contributor) => {
    try {
      await authedFetch(`/api/portal/contributors?id=${encodeURIComponent(c.id)}`, { method: 'DELETE' });
      toast.success('Removed', `${c.name} is off the contributors page.`);
      load();
    } catch (err) {
      toast.error('Not removed', (err as Error).message);
    }
  };

  return (
    <div>
      <AdminNavTabs />
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <SectionHeading title="Contributors" size="lg" as="h1" />
          <a href="/contributors" target="_blank" className="inline-flex items-center gap-1.5 text-[0.875rem] font-semibold text-brand hover:underline">
            See the page <ExternalLink className="h-4 w-4" aria-hidden />
          </a>
        </div>
        <p className="-mt-3 max-w-2xl text-[0.9375rem] text-ink-muted">
          Members who help the house from outside the council: they take part in every event, win flagship events, guide people or take sessions. Add their email and they can put up their own photo from their profile.
        </p>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
          <Card elevation={1} className="p-5">
            <form onSubmit={add} className="space-y-4">
              <h2 className="text-[1rem] font-semibold text-ink">Add a contributor</h2>
              <div className="space-y-1.5">
                <label htmlFor="ct-name" className="block text-[0.8125rem] font-medium text-ink">Name</label>
                <input id="ct-name" required value={name} maxLength={CONTRIBUTOR_LIMITS.name} onChange={(e) => setName(e.target.value)} className="ed-field" />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="ct-what" className="block text-[0.8125rem] font-medium text-ink">How they help</label>
                <input id="ct-what" required value={contribution} maxLength={CONTRIBUTOR_LIMITS.contribution} onChange={(e) => setContribution(e.target.value)} placeholder="Won Paradox and took Python revision sessions" className="ed-field" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="ct-email" className="block text-[0.8125rem] font-medium text-ink">
                    Email <span className="font-normal text-ink-faint">(lets them add a photo)</span>
                  </label>
                  <input id="ct-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="…@ds.study.iitm.ac.in" className="ed-field" />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="ct-tenure" className="block text-[0.8125rem] font-medium text-ink">Year</label>
                  <input id="ct-tenure" value={tenure} maxLength={CONTRIBUTOR_LIMITS.tenure} onChange={(e) => setTenure(e.target.value)} placeholder="2026-27" className="ed-field" />
                </div>
              </div>
              <Button type="submit" variant="primary" isLoading={saving}>Add contributor</Button>
            </form>
          </Card>

          <Card elevation={1} className="p-2">
            {list === null ? (
              <div className="space-y-2 p-3" aria-hidden>
                <div className="h-14 animate-pulse rounded-lg bg-surface-sunken" />
                <div className="h-14 animate-pulse rounded-lg bg-surface-sunken" />
              </div>
            ) : list.length === 0 ? (
              <EmptyState title="No contributors yet" description="Add the first member who keeps showing up for the house." />
            ) : (
              <ul className="divide-y divide-hairline">
                {list.map((c) => (
                  <li key={c.id} className="flex items-center gap-3 p-3">
                    {c.photo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={c.photo} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover" />
                    ) : (
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-surface-sunken font-semibold text-ink">{c.name.charAt(0)}</span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-ink">{c.name}</span>
                      <span className="block truncate text-[0.8125rem] text-ink-muted">
                        {c.contribution}
                        {c.tenure ? `, ${c.tenure.replace('-', '–')}` : ''}
                      </span>
                    </span>
                    <button type="button" onClick={() => remove(c)} aria-label={`Remove ${c.name}`} className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-ink-faint hover:bg-signal-danger/10 hover:text-signal-danger">
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

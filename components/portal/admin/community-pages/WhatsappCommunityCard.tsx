'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/portal/ui/Button';
import { Card } from '@/components/portal/ui/Card';
import { useToast } from '@/components/portal/ui/Toast';
import { isMockMode } from '@/lib/core/mode';
import { loadWhatsappCommunity, saveWhatsappCommunity } from '@/lib/portal/portalApi';

/** The house's one WhatsApp community link: what every member gets after sending the join form. */
export function WhatsappCommunityCard() {
  const toast = useToast();
  const [url, setUrl] = useState('');
  /** What is saved; null until it has loaded, so an unread link is never saved over. */
  const [saved, setSaved] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isMockMode) return setSaved('');
    loadWhatsappCommunity()
      .then((r) => {
        setUrl(r.url);
        setSaved(r.url);
      })
      .catch(() => setFailed(true));
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const next = isMockMode ? url.trim() : (await saveWhatsappCommunity(url)).url;
      setUrl(next);
      setSaved(next);
      toast.success('Saved', next ? 'Everyone who sends the join form now gets this link.' : 'The link is removed. Members will be told the heads will add them.');
    } catch (err) {
      toast.error('Not saved', (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card elevation={1} className="p-5">
      <form onSubmit={save}>
        <label htmlFor="wa-link" className="block text-[1.0625rem] font-semibold text-ink">WhatsApp community link</label>
        <p id="wa-help" className="mt-1 text-[0.9375rem] text-ink-muted">
          One link for the whole house. Members get it after they send the join form, then open their communities&apos; groups inside it.
        </p>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row">
          <input
            id="wa-link"
            type="url"
            aria-describedby="wa-help"
            value={url}
            disabled={saved === null}
            onChange={(e) => setUrl(e.target.value)}
            placeholder={saved === null && !failed ? 'Loading…' : 'https://chat.whatsapp.com/…'}
            className="ed-field min-w-0 flex-1"
          />
          <Button type="submit" variant="primary" isLoading={saving} disabled={saved === null || url.trim() === saved}>Save link</Button>
        </div>
        {failed && <p role="alert" className="mt-2 text-[0.875rem] text-[#c8102e]">The saved link did not load. Refresh the page to try again.</p>}
        {saved === '' && <p className="mt-2 text-[0.875rem] text-ink-muted">No link is saved yet, so members don&apos;t get one.</p>}
      </form>
    </Card>
  );
}

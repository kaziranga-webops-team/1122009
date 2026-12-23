'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, ImagePlus, Loader2 } from 'lucide-react';
import { isMockMode } from '@/lib/core/mode';
import { authedFetch } from '@/lib/portal/authedFetch';
import { useToast } from '@/components/portal/ui/Toast';
import type { Contributor } from '@/lib/portal/contributors';

/**
 * Shown only to members on the contributors list: their thank-you note as
 * the website shows it, and a way to put up (or take down) their photo.
 */
export function ContributorPhoto() {
  const toast = useToast();
  const [me, setMe] = useState<Contributor | null>(null);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isMockMode) return;
    authedFetch<{ contributor: Contributor | null }>('/api/portal/contributors/me')
      .then((d) => setMe(d.contributor))
      .catch(() => {});
  }, []);

  if (!me) return null;

  const upload = async (file: File) => {
    setBusy(true);
    try {
      const body = new FormData();
      body.append('file', file);
      const d = await authedFetch<{ photo: string }>('/api/portal/contributors/me', { method: 'POST', body });
      setMe((m) => (m ? { ...m, photo: d.photo } : m));
      toast.success('Photo added', 'The contributors page shows it within a few minutes.');
    } catch (e) {
      toast.error('Not uploaded', (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const removePhoto = async () => {
    setBusy(true);
    try {
      await authedFetch('/api/portal/contributors/me', { method: 'DELETE' });
      setMe((m) => (m ? { ...m, photo: '' } : m));
      toast.success('Photo removed', 'Your name stays on the page.');
    } catch (e) {
      toast.error('Not removed', (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="contributor" className="rounded-[22px] border border-hairline bg-surface-raised p-5 shadow-e-1 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="contributor" className="text-[1.0625rem] font-semibold text-ink">
          You&apos;re on the contributors page
        </h2>
        <Link href="/contributors" target="_blank" className="inline-flex items-center gap-1 text-[0.875rem] font-semibold text-brand hover:underline">
          See it <ArrowUpRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
      <p className="mt-1 text-[0.875rem] text-ink-muted">The house thanks you for this: &ldquo;{me.contribution}&rdquo;. Add a photo if you&apos;d like it next to your name.</p>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        {me.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={me.photo} alt="" className="h-16 w-16 rounded-full object-cover ring-2 ring-brand/25 ring-offset-2 ring-offset-[rgb(var(--surface-raised))]" />
        ) : (
          <span className="grid h-16 w-16 place-items-center rounded-full bg-surface-sunken text-[1.4rem] font-semibold text-ink">{me.name.charAt(0)}</span>
        )}
        <input ref={input} type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
        <button
          type="button"
          disabled={busy}
          onClick={() => input.current?.click()}
          className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-brand px-5 text-[0.9375rem] font-semibold text-white hover:opacity-90 disabled:opacity-60"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <ImagePlus className="h-4 w-4" aria-hidden />}
          {me.photo ? 'Change photo' : 'Add a photo'}
        </button>
        {me.photo && (
          <button type="button" disabled={busy} onClick={removePhoto} className="h-11 rounded-[10px] px-4 text-[0.9375rem] font-semibold text-ink-muted hover:bg-surface-sunken">
            Remove photo
          </button>
        )}
      </div>
    </section>
  );
}

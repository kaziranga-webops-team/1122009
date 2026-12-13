'use client';
export const dynamic = 'force-dynamic';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence } from 'framer-motion';
import { ArrowRight, Pencil } from 'lucide-react';
import { FaWhatsapp } from 'react-icons/fa';
import BottomSheet from '@/components/kz/BottomSheet';
import CommunityPatch from '@/components/communities/CommunityPatch';
import { JoinForm } from '@/components/communities/join-community/JoinForm';
import type { SavedJoin } from '@/components/communities/join-community/types';
import { useAuth } from '@/context/AuthContext';
import { auth, isMockMode } from '@/lib/core/firebase';
import { communityBySlug } from '@/lib/communities/communities';
import { ALL_QUESTIONS } from '@/lib/communities/communityJoin';
import { loadFeed } from '@/lib/core/feeds';
import { withPage, type CommunityPage } from '@/lib/portal/communityPages';

const day = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

/**
 * My communities: every community you asked to join, what you told them,
 * a way to change it, and the WhatsApp group once its heads have shared one.
 */
export default function MyCommunitiesPage() {
  const { user } = useAuth();
  const [joins, setJoins] = useState<SavedJoin[] | null>(null);
  const [pages, setPages] = useState<Record<string, CommunityPage>>({});
  const [editing, setEditing] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (isMockMode || !auth?.currentUser) return setJoins([]);
    try {
      const t = await auth.currentUser.getIdToken();
      const r = await fetch('/api/communities/join?mine=1', { headers: { Authorization: `Bearer ${t}` } });
      const d = (await r.json()) as { joins?: SavedJoin[] };
      setJoins(d.joins ?? []);
    } catch {
      setJoins([]);
    }
  }, []);

  useEffect(() => {
    void load();
    void loadFeed<Record<string, CommunityPage>>('/api/communities').then((p) => setPages(p ?? {}));
  }, [load, user?.uid]);

  const close = useCallback(() => {
    setEditing(null);
    void load();
  }, [load]);

  const editingCommunity = editing ? communityBySlug(editing) : undefined;

  return (
    <div className="space-y-6 pb-12">
      <header>
        <h1 className="font-display text-display-lg text-ink">My communities</h1>
        <p className="mt-1 text-body text-ink-muted">What you sent each community, and the way into its group.</p>
      </header>

      {joins === null ? (
        <div className="grid gap-4 md:grid-cols-2" aria-hidden>
          <div className="h-48 animate-pulse rounded-[16px] bg-surface-sunken" />
          <div className="h-48 animate-pulse rounded-[16px] bg-surface-sunken" />
        </div>
      ) : joins.length === 0 ? (
        <section className="rounded-[16px] border border-dashed border-hairline-strong p-8 text-center">
          <h2 className="text-[1.0625rem] font-semibold text-ink">You haven&apos;t joined a community yet</h2>
          <p className="mx-auto mt-1 max-w-md text-[0.9375rem] text-ink-muted">
            Code, chess, music, debate, photography and more. Pick one and the form takes about two minutes.
          </p>
          <Link href="/communities" className="mt-4 inline-flex h-11 items-center gap-2 rounded-full bg-brand px-5 text-[0.9375rem] font-semibold text-white hover:opacity-90">
            Find a community <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </section>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {joins.map((j) => {
            const base = communityBySlug(j.slug);
            if (!base) return null;
            const c = withPage(base, pages[j.slug]);
            const answered = ALL_QUESTIONS.filter((q) => {
              const v = j.form?.extra?.[q.id];
              return Array.isArray(v) ? v.length : Boolean(v);
            });
            return (
              <li key={j.slug} className="flex flex-col overflow-hidden rounded-[16px] border border-hairline bg-surface-raised">
                <div className="flex items-center gap-4 p-4" style={{ background: c.bg, color: c.ink }}>
                  <CommunityPatch c={c} size={56} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-[1.25rem] leading-tight">{c.name}</p>
                    <p className="truncate text-[0.8125rem] opacity-90">
                      Asked {day(j.createdAt || j.updatedAt)}
                      {j.updatedAt && j.createdAt && j.updatedAt !== j.createdAt ? ` · edited ${day(j.updatedAt)}` : ''}
                    </p>
                  </div>
                </div>

                <dl className="grid flex-1 grid-cols-2 gap-x-4 gap-y-2.5 p-4 text-[0.875rem]">
                  {[
                    ['Name', j.form?.name],
                    ['Region', j.form?.region],
                    ['WhatsApp', j.form?.phone],
                    ...answered.slice(0, 5).map((q) => {
                      const v = j.form?.extra?.[q.id];
                      return [q.label, Array.isArray(v) ? v.join(', ') : v] as const;
                    }),
                  ].map(([k, v]) => (
                    <div key={k} className="min-w-0">
                      <dt className="truncate text-[0.75rem] text-ink-muted">{k}</dt>
                      <dd className="truncate font-medium text-ink">{v || '—'}</dd>
                    </div>
                  ))}
                </dl>

                <div className="flex flex-wrap gap-2 border-t border-hairline p-3">
                  {c.joinUrl ? (
                    <a href={c.joinUrl} target="_blank" rel="noopener noreferrer" className="inline-flex h-10 items-center gap-2 rounded-full bg-[#25d366] px-4 text-[0.875rem] font-semibold text-[#0b1a10] hover:opacity-90">
                      <FaWhatsapp className="h-4 w-4" aria-hidden /> WhatsApp group
                    </a>
                  ) : (
                    <span className="inline-flex h-10 items-center px-2 text-[0.8125rem] text-ink-muted">The heads will share the group link soon.</span>
                  )}
                  <button
                    type="button"
                    onClick={() => setEditing(j.slug)}
                    className="ml-auto inline-flex h-10 items-center gap-2 rounded-full border border-hairline-strong px-4 text-[0.875rem] font-semibold text-ink hover:bg-surface-sunken"
                  >
                    <Pencil className="h-4 w-4" aria-hidden /> Edit answers
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <AnimatePresence>
        {editingCommunity && (
          <BottomSheet label={`Edit your answers for ${editingCommunity.name}`} onClose={close}>
            <JoinForm c={withPage(editingCommunity, pages[editingCommunity.slug])} onClose={close} />
          </BottomSheet>
        )}
      </AnimatePresence>
    </div>
  );
}

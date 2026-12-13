'use client';

import React from 'react';
import Link from 'next/link';
import { Megaphone } from 'lucide-react';
import type { Announcement } from '@/lib/portal/announcements';
import { isSafeLink } from '@/lib/portal/announcements';
import { communityBySlug } from '@/lib/communities/communities';
import { BlockHeader } from './BlockHeader';

const audienceOf = (a: Announcement) =>
  a.audience === 'COMMUNITY'
    ? communityBySlug(a.communitySlug || '')?.name
    : a.audience === 'REGION'
      ? a.region
      : null;

export const Announcements: React.FC<{ items: Announcement[]; manageHref?: string }> = ({ items, manageHref }) => (
  <section aria-label="Announcements" id="announcements">
    <BlockHeader title="Announcements" href={manageHref} linkLabel="Post" />
    <ul className="rounded-[16px] bg-surface-raised border border-hairline shadow-e-1 divide-y divide-hairline">
      {items.map((n) => {
        const body = (
          <div className="flex items-start gap-3 p-4">
            <span className="mt-0.5 grid place-items-center w-8 h-8 rounded-lg bg-brand/10 text-brand shrink-0">
              <Megaphone className="w-4 h-4" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[0.875rem] font-semibold text-ink">
                {n.title}
                {audienceOf(n) && <span className="ml-2 text-[0.75rem] font-medium text-ink-faint">{audienceOf(n)}</span>}
              </p>
              <p className="text-[0.8125rem] text-ink-muted clamp-3 whitespace-pre-line">{n.body}</p>
            </div>
            <time className="text-[0.75rem] text-ink-faint shrink-0 nums" dateTime={n.createdAt}>
              {whenAgo(n.createdAt)}
            </time>
          </div>
        );
        return (
          <li key={n.id}>
            {n.linkUrl && isSafeLink(n.linkUrl) ? (
              <Link href={n.linkUrl} className="block hover:bg-surface-sunken/50 transition-colors">
                {body}
              </Link>
            ) : (
              body
            )}
          </li>
        );
      })}
    </ul>
  </section>
);

function whenAgo(iso: string): string {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (!Number.isFinite(mins)) return '';
  if (mins < 60) return `${Math.max(mins, 1)}m`;
  if (mins < 1440) return `${Math.round(mins / 60)}h`;
  return `${Math.round(mins / 1440)}d`;
}

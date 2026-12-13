'use client';

import React, { useEffect, useState } from 'react';
import { Check, ChevronDown, Eye, Undo2 } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { ROLE_LABELS } from '@/lib/portal/permissions';
import { VIEW_AS_OPTIONS } from '@/lib/portal/roles';
import { COMMUNITIES, communityBySlug } from '@/lib/communities/communities';
import type { UserRole } from '@/types/portal';
import { cn } from '@/lib/core/utils';

const HINTS: Record<UserRole, string> = {
  SUPER_ADMIN: 'Everything, including roles and access',
  ADMIN: 'Events, registrations and site content',
  RC: 'All events and registrations',
  COMMUNITY_HEAD: "One community's page, events and results",
  USER: 'What every member sees',
};

/**
 * "View the portal as", inside the account drawer (it used to sit in the top
 * bar). A row that shows the role you are viewing as and opens, in place,
 * the roles you may switch to — always lower than your own — and, for
 * Community Head, which community to preview. Hidden for plain members.
 */
export const ViewAsSection: React.FC<{ onDone?: () => void }> = ({ onDone }) => {
  const { realRole, viewAs, setViewAs } = useAuth();
  const [open, setOpen] = useState(false);
  const [pickCommunity, setPickCommunity] = useState(false);

  useEffect(() => {
    if (!open) setPickCommunity(false);
  }, [open]);

  if (!realRole || VIEW_AS_OPTIONS[realRole].length === 0) return null;

  const current = viewAs?.role ?? realRole;
  const options: UserRole[] = [realRole, ...VIEW_AS_OPTIONS[realRole]];
  // A real community head previews as themselves; anyone else picks a community.
  const needsCommunity = realRole !== 'COMMUNITY_HEAD';

  const choose = async (role: UserRole, community?: string) => {
    if (role === 'COMMUNITY_HEAD' && needsCommunity && !community) {
      setPickCommunity(true);
      return;
    }
    await setViewAs(role, community ?? null);
    setOpen(false);
    onDone?.();
  };

  return (
    <div className={cn('rounded-xl border', viewAs ? 'border-signal-warn/40 bg-signal-warn/10' : 'border-hairline')}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left"
      >
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-surface-sunken">
          <Eye className="h-[18px] w-[18px] text-ink-muted" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[0.9375rem] font-semibold text-ink">View the portal as</span>
          <span className={cn('block truncate text-caption', viewAs ? 'text-signal-warn' : 'text-ink-muted')}>{ROLE_LABELS[current]}</span>
        </span>
        <ChevronDown className={cn('h-4 w-4 shrink-0 text-ink-faint transition-transform', open && 'rotate-180')} aria-hidden />
      </button>

      {open && (
        <div className="px-1.5 pb-1.5">
          {!pickCommunity ? (
            <div role="radiogroup" aria-label="View the portal as">
              <p className="px-3 pb-1.5 text-[0.75rem] text-ink-muted">Actions use that role&apos;s permissions.</p>
              {options.map((role) => {
                const active = role === current;
                const own = role === realRole;
                return (
                  <button
                    key={role}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => choose(role)}
                    className={cn(
                      'w-full flex items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors',
                      active ? 'bg-brand-soft' : 'hover:bg-surface-sunken'
                    )}
                  >
                    <span className="mt-0.5 w-4 shrink-0">{active && <Check className="w-4 h-4 text-brand" aria-hidden />}</span>
                    <span className="min-w-0">
                      <span className="block text-[0.875rem] font-bold text-ink">
                        {ROLE_LABELS[role]}
                        {own && <span className="ml-1.5 text-[0.75rem] font-semibold text-ink-muted">(you)</span>}
                      </span>
                      <span className="block text-[0.75rem] text-ink-muted">{HINTS[role]}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <>
              <p className="px-3 pb-1.5 text-[0.75rem] text-ink-muted">Which community do you want to preview?</p>
              <div className="max-h-60 overflow-y-auto" data-lenis-prevent>
                {COMMUNITIES.map((c) => (
                  <button
                    key={c.slug}
                    type="button"
                    onClick={() => choose('COMMUNITY_HEAD', c.slug)}
                    className="w-full rounded-xl px-3 py-2 text-left text-[0.875rem] font-semibold text-ink hover:bg-surface-sunken"
                  >
                    {c.name}
                    <span className="ml-1.5 text-[0.75rem] font-normal text-ink-muted">{c.focus}</span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setPickCommunity(false)}
                className="mt-1 w-full rounded-xl px-3 py-2 text-left text-[0.8125rem] text-ink-muted hover:bg-surface-sunken"
              >
                Back to roles
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
};

/** Full-width notice while the portal is shown as another role, with the way back. */
export const ViewAsBanner: React.FC = () => {
  const { realRole, viewAs, setViewAs } = useAuth();
  if (!realRole || !viewAs) return null;

  const community = viewAs.community ? communityBySlug(viewAs.community) : undefined;

  return (
    <div role="status" className="bg-signal-warn/15 border-b border-signal-warn/30 px-[var(--gutter,1rem)] py-2">
      <div className="mx-auto flex max-w-[1680px] flex-wrap items-center justify-between gap-x-4 gap-y-1.5 px-3 sm:px-4">
        <p className="flex items-center gap-2 text-[0.8125rem] text-ink">
          <Eye className="w-4 h-4 shrink-0 text-signal-warn" aria-hidden />
          <span>
            You&apos;re viewing the portal as <strong>{ROLE_LABELS[viewAs.role]}</strong>
            {community && (
              <>
                {' '}
                of <strong>{community.name}</strong>
              </>
            )}
            . Actions use that role&apos;s permissions.
          </span>
        </p>
        <button
          type="button"
          onClick={() => setViewAs(realRole)}
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[0.8125rem] font-bold text-ink bg-surface-raised border border-hairline hover:border-hairline-strong"
        >
          <Undo2 className="w-3.5 h-3.5" aria-hidden />
          Back to {ROLE_LABELS[realRole]}
        </button>
      </div>
    </div>
  );
};

'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { isMockMode } from '@/lib/core/mode';
import { mockStore } from '@/lib/portal/firebase/mockStore';
import type { AuditLog, UserProfile } from '@/types/portal';
import { Card } from '@/components/portal/ui/Card';
import { SectionHeading } from '@/components/portal/ui/Section';
import { RowSkeleton } from '@/components/portal/ui/Skeleton';
import { SuperAdminNavTabs } from '@/components/portal/super-admin/SuperAdminNavTabs';
import { TenureManager } from '@/components/portal/super-admin/TenureManager';
import { countMembers, listAudit } from '@/lib/portal/db/people';

const ago = (iso?: string) => {
  const t = iso ? new Date(iso).getTime() : NaN;
  if (!Number.isFinite(t)) return '';
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 60) return `${Math.max(m, 1)} min ago`;
  if (m < 1440) return `${Math.round(m / 60)} h ago`;
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' }).format(new Date(t));
};

/** "ROLE_CHANGED" → "Role changed". */
const readable = (action: string) => {
  const s = action.replace(/_/g, ' ').toLowerCase();
  return s.charAt(0).toUpperCase() + s.slice(1);
};

/** Who each number counts: everyone, RCs, community heads, admins. */
const GROUPS: (UserProfile['role'][] | undefined)[] = [undefined, ['RC'], ['COMMUNITY_HEAD'], ['ADMIN', 'SUPER_ADMIN']];

/**
 * The super admin's start page (People → Overview): the house in numbers,
 * latest changes and active tenure. Access is verified automatically from
 * the house allocation sheet on sign-in.
 */
export function HouseOverview() {
  const { user } = useAuth();
  const router = useRouter();

  const [counts, setCounts] = useState([0, 0, 0, 0]);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user && user.role !== 'SUPER_ADMIN') {
      router.replace('/dashboard');
      return;
    }
    if (!user) return;
    (async () => {
      setLoading(true);
      try {
        if (isMockMode) {
          const on = mockStore.getUsers().filter((m) => !m.isAccessRevoked);
          setCounts(GROUPS.map((roles) => on.filter((m) => !roles || roles.includes(m.role)).length));
          setLogs(mockStore.getAuditLogs().slice(0, 6));
          return;
        }
        const [recent, ...found] = await Promise.all([listAudit(6), ...GROUPS.map((roles) => countMembers(roles))]);
        setCounts(found);
        setLogs(recent);
      } catch (err) {
        console.error('House overview: could not load', err);
      } finally {
        setLoading(false);
      }
    })();
  }, [user, router]);

  if (!user || user.role !== 'SUPER_ADMIN') return null;

  const numbers = [
    { label: 'Members signed up', value: counts[0], href: '/super-admin/roles' },
    { label: 'RCs', value: counts[1], href: '/super-admin/roles' },
    { label: 'Community heads', value: counts[2], href: '/super-admin/roles' },
    { label: 'Admins', value: counts[3], href: '/super-admin/roles' },
  ];

  return (
    <div>
      <SuperAdminNavTabs />

      <div className="space-y-8">
        <SectionHeading title="House overview" size="lg" as="h1" />

        {/* ─── The house in numbers ─── */}
        <section aria-labelledby="numbers">
          <h2 id="numbers" className="mb-3 text-[1.0625rem] font-semibold text-ink">
            The house in numbers
          </h2>
          <dl className="grid grid-cols-2 overflow-hidden rounded-2xl border border-hairline bg-surface-raised shadow-e-1 sm:grid-cols-2 lg:grid-cols-4">
            {numbers.map((n) => (
              <Link key={n.label} href={n.href} className="border-b border-r border-hairline p-4 transition-colors hover:bg-surface-sunken/60">
                <dt className="text-[0.8125rem] text-ink-muted">{n.label}</dt>
                <dd className="mt-1 font-display text-[1.5rem] font-extrabold text-ink nums">{loading ? '–' : n.value}</dd>
              </Link>
            ))}
          </dl>
        </section>

        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          {/* ─── Latest changes ─── */}
          <section aria-labelledby="latest">
            <div className="mb-3 flex items-center justify-between">
              <h2 id="latest" className="text-[1.0625rem] font-semibold text-ink">
                Latest changes
              </h2>
              <Link href="/super-admin/audit-logs" className="text-[0.875rem] font-semibold text-brand hover:underline">
                Activity log
              </Link>
            </div>
            <Card elevation={1}>
              {loading ? (
                <div className="p-4">
                  <RowSkeleton />
                </div>
              ) : logs.length === 0 ? (
                <p className="px-5 py-4 text-[0.9375rem] text-ink-muted">No changes recorded yet.</p>
              ) : (
                <ul className="divide-y divide-hairline">
                  {logs.map((log) => (
                    <li key={log.id} className="flex items-start justify-between gap-3 px-5 py-3">
                      <div className="min-w-0">
                        <p className="text-[0.9375rem] font-medium text-ink">{readable(log.action)}</p>
                        <p className="truncate text-[0.8125rem] text-ink-muted">
                          {log.target ? `${log.target} · ` : ''}
                          {log.actorEmail}
                        </p>
                      </div>
                      <time className="shrink-0 text-[0.8125rem] text-ink-faint nums">{ago(log.timestamp)}</time>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </section>

          {/* ─── Tenure ─── */}
          <section aria-label="Tenure">
            <TenureManager />
          </section>
        </div>
      </div>
    </div>
  );
}

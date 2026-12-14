'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { AuditLog } from '@/types/portal';
import { isMockMode } from '@/lib/core/mode';
import { mockStore } from '@/lib/portal/firebase/mockStore';
import { AuditLogTable } from '@/components/portal/super-admin/AuditLogTable';
import { SuperAdminNavTabs } from '@/components/portal/super-admin/SuperAdminNavTabs';
import { SectionHeading } from '@/components/portal/ui/Section';
import { listAudit } from '@/lib/portal/db/people';

export function ActivityLog() {
  const { user } = useAuth();
  const router = useRouter();

  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchLogs = async () => {
    setLoading(true);
    if (isMockMode) {
      setLogs(mockStore.getAuditLogs());
      setLoading(false);
    } else {
      try {
        setLogs(await listAudit());
      } catch (err) {
        console.error('Error fetching audit logs:', err);
      } finally {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    if (user && user.role !== 'SUPER_ADMIN') {
      router.replace('/dashboard');
      return;
    }
    fetchLogs();
  }, [user, router]);

  if (!user || user.role !== 'SUPER_ADMIN') return null;

  return (
    <div className="space-y-6">
      <SuperAdminNavTabs />
      <SectionHeading title="Activity log" size="lg" as="h1" description="Every change made by admins, newest first. Entries cannot be edited." />

      {loading ? (
        <div className="p-8 text-center text-caption text-ink-faint">Loading activity…</div>
      ) : (
        <AuditLogTable logs={logs} />
      )}
    </div>
  );
}

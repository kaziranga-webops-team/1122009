'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { isMockMode } from '@/lib/core/mode';
import { mockStore } from '@/lib/portal/firebase/mockStore';
import { SuperAdminNavTabs } from '@/components/portal/super-admin/SuperAdminNavTabs';
import { Badge } from '@/components/portal/ui/Badge';
import { Button } from '@/components/portal/ui/Button';
import { RegistrationHistoryModal } from './RegistrationHistoryModal';
import type { ArchivedUserEntry, HistoryFilter } from './types';
import { CalendarCheck, FolderArchive } from 'lucide-react';
import { DataTable } from '@/components/portal/ui/DataTable';
import { EmptyState } from '@/components/portal/ui/EmptyState';
import { RowSkeleton } from '@/components/portal/ui/Skeleton';
import { listPastProfiles } from '@/lib/portal/db/people';
import { listRegistrations } from '@/lib/portal/db/registrations';
import { DataSheet } from '@/components/portal/ui/DataSheet';
import { FilterDropdown } from '@/components/portal/ui/FilterDropdown';
import { useWideScreen } from '@/components/portal/admin/content-manager/useWideScreen';
import { useFullWindow } from '@/components/portal/admin/content-manager/useFullWindow';
import { usePageSearch } from '@/lib/portal/pageSearch';


export function PastMembers() {
  const { user } = useAuth();
  const router = useRouter();

  const [archivedUsers, setArchivedUsers] = useState<ArchivedUserEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>('ALL');
  const searchQuery = usePageSearch('Search past members');
  const wide = useWideScreen();

  // Selected user for registration history modal
  const [selectedUserForEvents, setSelectedUserForEvents] = useState<ArchivedUserEntry | null>(
    null,
  );

  const fetchArchivedUsers = async () => {
    setLoading(true);

    if (isMockMode) {
      const { formerUsers, pastUsers } = mockStore.getHistoricalUsers();
      const combined: ArchivedUserEntry[] = [
        ...pastUsers.map((p) => ({
          user: p.user,
          hasEventHistory: true,
          registrationCount: p.eventRegistrationsCount,
          registrations: p.registrations,
        })),
        ...formerUsers.map((f) => ({
          user: f.user,
          hasEventHistory: false,
          registrationCount: 0,
          registrations: [],
        })),
      ];
      setArchivedUsers(combined);
      setLoading(false);
    } else {
      try {
        const people = await listPastProfiles();
        const allRegs = people.length ? await listRegistrations({ userIds: people.map((u) => u.uid) }) : [];

        const entries: ArchivedUserEntry[] = [];

        people.forEach((u) => {
          if (u.isAccessRevoked === true) {
            const userRegs = allRegs.filter(
              (r) => r.userId === u.uid || r.emailSnapshot?.toLowerCase() === u.email.toLowerCase(),
            );

            entries.push({
              user: u,
              hasEventHistory: userRegs.length > 0,
              registrationCount: userRegs.length,
              registrations: userRegs,
            });
          }
        });

        setArchivedUsers(entries);
      } catch (err) {
        console.error('Error fetching archived users:', err);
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
    fetchArchivedUsers();

    if (isMockMode) {
      const unsubscribe = mockStore.subscribe(() => {
        fetchArchivedUsers();
      });
      return () => {
        unsubscribe();
      };
    }
  }, [user, router]);

  if (!user || user.role !== 'SUPER_ADMIN') return null;

  const withEventsCount = archivedUsers.filter((h) => h.hasEventHistory).length;
  const noEventsCount = archivedUsers.filter((h) => !h.hasEventHistory).length;

  const filteredUsers = archivedUsers.filter((item) => {
    const matchesFilter =
      historyFilter === 'ALL'
        ? true
        : historyFilter === 'WITH_EVENTS'
          ? item.hasEventHistory
          : !item.hasEventHistory;

    const matchesSearch =
      searchQuery === '' ||
      item.user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.user.email.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesFilter && matchesSearch;
  });

  useFullWindow(wide && !loading && archivedUsers.length > 0);

  return (
    <div {...(wide ? { 'data-sheet-manager': '' } : {})} className="space-y-4">
      <SuperAdminNavTabs />

      {/* One row: the title on the left; the filter and how many on the right. Search is the top bar's. */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h1 className="mr-auto font-display text-title-lg font-extrabold text-ink">Past members</h1>
        <FilterDropdown<HistoryFilter>
          label="History"
          value={historyFilter}
          onChange={setHistoryFilter}
          options={[
            { id: 'ALL', label: 'Everyone', count: archivedUsers.length },
            { id: 'WITH_EVENTS', label: 'Took part in events', count: withEventsCount },
            { id: 'NO_EVENTS', label: 'No events', count: noEventsCount },
          ]}
        />
        <span className="text-[0.85rem] text-ink-muted nums" aria-live="polite">
          {filteredUsers.length === archivedUsers.length ? `${archivedUsers.length} people` : `${filteredUsers.length} of ${archivedUsers.length}`}
        </span>
      </div>

      {wide && !loading && archivedUsers.length > 0 ? (
        <div className="flex min-h-0 flex-1 flex-col">
          <DataSheet
            caption="Past members"
            rows={filteredUsers}
            rowKey={(item) => item.user.uid || item.user.email}
            onRowClick={(item) => item.registrationCount > 0 && setSelectedUserForEvents(item)}
            rowLabel={(item) => `${item.user.name}'s registrations`}
            columns={[
              { id: 'name', label: 'Name', width: 200, value: (i) => i.user.name },
              { id: 'email', label: 'Email', width: 240, value: (i) => i.user.email },
              { id: 'region', label: 'Region', width: 120, value: (i) => i.user.region || '' },
              { id: 'level', label: 'Level', width: 110, value: (i) => i.user.level || '' },
              { id: 'programme', label: 'Programme', width: 220, value: (i) => i.user.programme || '' },
              { id: 'term', label: 'Term', width: 90, value: (i) => i.user.term || '' },
              { id: 'regs', label: 'Registrations', width: 130, value: (i) => i.registrationCount, align: 'right' },
              {
                id: 'seen',
                label: 'Last signed in',
                width: 140,
                value: (i) => (i.user.lastLoginAt ? new Date(i.user.lastLoginAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : ''),
                sortValue: (i) => i.user.lastLoginAt || '',
                align: 'right',
              },
            ]}
            empty={<EmptyState icon={<FolderArchive />} title="No one matches" description="Try a different word, or show everyone." />}
          />
        </div>
      ) : (
      <DataTable
        columns={[
          {
            id: 'user',
            header: 'Student',
            primary: true,
            sortValue: (item) => item.user.name,
            cell: (item) => (
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className="grid place-items-center w-8 h-8 rounded-[8px] shrink-0
                    bg-brand-soft text-brand font-display font-bold text-micro uppercase"
                  aria-hidden
                >
                  {item.user.name.charAt(0) || 'U'}
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold text-ink truncate">{item.user.name}</span>
                  <span className="block font-mono text-micro text-ink-faint truncate">
                    {item.user.email}
                  </span>
                </span>
              </div>
            ),
          },
          {
            id: 'status',
            header: 'Status',
            sortValue: (item) => (item.hasEventHistory ? 1 : 0),
            cell: (item) =>
              item.hasEventHistory ? (
                <Badge tone="warn" size="sm">
                  Has history
                </Badge>
              ) : (
                <Badge tone="neutral" size="sm">
                  No events
                </Badge>
              ),
          },
          {
            id: 'participation',
            header: 'Registrations',
            sortValue: (item) => item.registrationCount,
            cell: (item) =>
              item.registrationCount > 0 ? (
                <span className="inline-flex items-center gap-1.5 font-semibold text-ink nums">
                  <CalendarCheck className="w-3.5 h-3.5 text-accent" aria-hidden />
                  {item.registrationCount}
                </span>
              ) : (
                <span className="text-ink-faint">0</span>
              ),
          },
          {
            id: 'lastActive',
            header: 'Last active',
            sortValue: (item) =>
              item.user.lastLoginAt ? new Date(item.user.lastLoginAt).getTime() : 0,
            cell: (item) => (
              <span className="font-mono text-micro text-ink-muted">
                {item.user.lastLoginAt
                  ? new Date(item.user.lastLoginAt).toLocaleDateString()
                  : 'Never'}
              </span>
            ),
          },
        ]}
        rows={filteredUsers}
        rowKey={(item) => item.user.uid || item.user.email}
        caption="Archived accounts"
        actions={(item) =>
          item.registrationCount > 0 ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSelectedUserForEvents(item)}
              leftIcon={<CalendarCheck className="w-3.5 h-3.5" />}
            >
              Registrations
            </Button>
          ) : (
            <span className="text-micro text-ink-faint">—</span>
          )
        }
        empty={
          loading ? (
            <div className="space-y-3">
              <RowSkeleton />
              <RowSkeleton />
              <RowSkeleton />
            </div>
          ) : (
            <EmptyState
              icon={<FolderArchive />}
              title="No archived accounts"
              description="Accounts removed from the allowed registry appear here with their event history preserved."
            />
          )
        }
      />
      )}

      <RegistrationHistoryModal entry={selectedUserForEvents} onClose={() => setSelectedUserForEvents(null)} />
    </div>
  );
}

'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { isMockMode, db } from '@/lib/core/firebase';
import { mockStore } from '@/lib/portal/firebase/mockStore';
import { collection, getDocs } from 'firebase/firestore';
import { getAllRegistrationsGroupRef } from '@/lib/portal/firebase/paths';
import { SuperAdminNavTabs } from '@/components/portal/super-admin/SuperAdminNavTabs';
import { SectionHeading } from '@/components/portal/ui/Section';
import { Badge } from '@/components/portal/ui/Badge';
import { Button } from '@/components/portal/ui/Button';
import { RegistrationHistoryModal } from './RegistrationHistoryModal';
import type { Registration, UserProfile } from '@/types/portal';
import type { ArchivedUserEntry, HistoryFilter } from './types';
import { CalendarCheck, FolderArchive } from 'lucide-react';
import { DataTable } from '@/components/portal/ui/DataTable';
import { EmptyState } from '@/components/portal/ui/EmptyState';
import { RowSkeleton } from '@/components/portal/ui/Skeleton';
import { SearchInput } from '@/components/portal/ui/SearchInput';
import { FilterSelect } from '@/components/portal/ui/FilterSelect';
import { FilterToolbar } from '@/components/portal/ui/FilterToolbar';


export function PastMembers() {
  const { user } = useAuth();
  const router = useRouter();

  const [archivedUsers, setArchivedUsers] = useState<ArchivedUserEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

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
        const [usersSnap, regsSnap] = await Promise.all([
          getDocs(collection(db, 'users')),
          getDocs(getAllRegistrationsGroupRef()),
        ]);

        const allRegs: Registration[] = [];
        regsSnap.forEach((d) => allRegs.push({ id: d.id, ...d.data() } as Registration));

        const entries: ArchivedUserEntry[] = [];

        usersSnap.forEach((doc) => {
          const u = { uid: doc.id, ...doc.data() } as UserProfile;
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

  return (
    <div className="space-y-6">
      <SuperAdminNavTabs />

      <SectionHeading
        title="Past members"
        size="lg"
        as="h1"
        description="People no longer allocated to Kaziranga House on the sheet. They can't sign in, but their event history is kept."
      />

      {/* Search & Filter Controls */}
      <FilterToolbar
        variant="bare"
        totalCount={archivedUsers.length}
        filteredCount={filteredUsers.length}
        countLabel="accounts"
        filterTitle="Filter archived accounts"
        filterCount={historyFilter !== 'ALL' ? 1 : 0}
        hasActiveFilters={historyFilter !== 'ALL' || Boolean(searchQuery.trim())}
        onReset={() => {
          setHistoryFilter('ALL');
          setSearchQuery('');
        }}
        search={
          <SearchInput
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Search by student name or email…"
            aria-label="Search archived accounts"
          />
        }
        filters={
          <div className="space-y-1.5">
            <label className="block text-micro font-display font-semibold text-ink-muted">
              Account History Status
            </label>
            <FilterSelect
              value={historyFilter}
              onChange={(val) => setHistoryFilter(val as HistoryFilter)}
              options={[
                { value: 'ALL', label: `All Archived (${archivedUsers.length})` },
                { value: 'WITH_EVENTS', label: `With Event History (${withEventsCount})` },
                { value: 'NO_EVENTS', label: `No Event History (${noEventsCount})` },
              ]}
              icon={<FolderArchive className="w-4 h-4" />}
              ariaLabel="Filter archived accounts by history status"
              containerClassName="w-full"
            />
          </div>
        }
      />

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
                  className="grid place-items-center w-8 h-8 rounded-full shrink-0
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

      <RegistrationHistoryModal entry={selectedUserForEvents} onClose={() => setSelectedUserForEvents(null)} />
    </div>
  );
}

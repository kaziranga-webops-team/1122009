'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, CheckCircle2, Copy, Download, UsersRound, X } from 'lucide-react';
import type { UserProfile, UserRole } from '@/types/portal';
import { Button } from '@/components/portal/ui/Button';
import { RECENT_ROWS } from '@/lib/core/everyRow';
import { DataTable } from '@/components/portal/ui/DataTable';
import { DataSheet, sheetToCsv, type SheetColumn } from '@/components/portal/ui/DataSheet';
import { EmptyState } from '@/components/portal/ui/EmptyState';
import { ConfirmModal } from '@/components/portal/ui/ConfirmModal';
import { FilterDropdown } from '@/components/portal/ui/FilterDropdown';
import { useToast } from '@/components/portal/ui/Toast';
import { useWideScreen } from '@/components/portal/admin/content-manager/useWideScreen';
import { useFullWindow } from '@/components/portal/admin/content-manager/useFullWindow';
import { downloadCsvFile } from '@/lib/portal/utils/exportCsv';
import { usePageSearch } from '@/lib/portal/pageSearch';
import { ROLE_LABELS } from '@/lib/portal/permissions';
import { communityBySlug } from '@/lib/communities/communities';
import { RoleBadge } from './RoleBadge';
import { RoleModal } from './RoleModal';
import { useRoleChange } from './useRoleChange';
import { useUserDirectory } from './useUserDirectory';
import type { RoleFilter } from './types';

interface RoleManagerProps {
  /** The page's title, shown at the start of the controls row. */
  title: string;
  users: UserProfile[];
  onRoleUpdated?: () => void;
}

const ROLES: UserRole[] = ['SUPER_ADMIN', 'ADMIN', 'RC', 'COMMUNITY_HEAD', 'USER'];
const day = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' });
const when = (iso?: string) => {
  const d = iso ? new Date(iso) : null;
  return d && !Number.isNaN(d.getTime()) ? day.format(d) : '';
};
/** What a role leads: a head's communities, an RC's region. */
const leads = (u: UserProfile) =>
  u.role === 'COMMUNITY_HEAD'
    ? (u.communitySlugs ?? []).map((s) => communityBySlug(s)?.name ?? s).join(', ')
    : u.role === 'RC'
      ? u.rcRegion || ''
      : '';

/**
 * Every member, as a sheet on laptops (the website editor's sheet) and as
 * cards on phones. Search is the top bar's; role, region and level are
 * dropdowns; Export downloads what is shown. A role changes right in its
 * cell: Member, Admin or Super Admin after a one-line confirm; Community
 * head or RC open the role window to pick the community or region.
 */
export const RoleManager: React.FC<RoleManagerProps> = ({ title, users, onRoleUpdated }) => {
  const toast = useToast();
  const wide = useWideScreen();
  const directory = useUserDirectory(users);
  const { processedUsers, setSearchQuery, roleFilter, setRoleFilter, regionFilter, setRegionFilter, levelFilter, setLevelFilter, availableRegions, availableLevels } = directory;
  const change = useRoleChange(onRoleUpdated);
  const { targetUser, successMsg, setSuccessMsg, handleOpenModal, setSelectedRole, setTargetUser, selectedRole, isUpdating, handleConfirmRoleChange, currentUser } = change;
  // A quick change (no community or region to pick) confirms in one line instead of the window.
  const [quick, setQuick] = useState(false);

  const search = usePageSearch('Search members');
  useEffect(() => setSearchQuery(search), [search, setSearchQuery]);
  useFullWindow(wide && users.length > 0);

  const pickRole = (u: UserProfile, role: UserRole) => {
    if (role === u.role) return;
    handleOpenModal(u);
    setSelectedRole(role);
    setQuick(role !== 'COMMUNITY_HEAD' && role !== 'RC');
  };

  const columns = useMemo<SheetColumn<UserProfile>[]>(
    () => [
      { id: 'name', label: 'Name', width: 200, value: (u) => u.name },
      { id: 'email', label: 'Email', width: 240, value: (u) => u.email },
      { id: 'phone', label: 'Phone', width: 140, value: (u) => u.phone || '' },
      { id: 'region', label: 'Region', width: 120, value: (u) => u.region || '' },
      { id: 'level', label: 'Level', width: 110, value: (u) => u.level || '' },
      { id: 'programme', label: 'Programme', width: 220, value: (u) => u.programme || '' },
      { id: 'term', label: 'Term', width: 90, value: (u) => u.term || '' },
      {
        id: 'role',
        label: 'Role',
        width: 190,
        value: (u) => ROLE_LABELS[u.role] ?? u.role,
        sortValue: (u) => ROLES.indexOf(u.role),
        render: (u) => (
          <select
            value={u.role}
            onChange={(e) => pickRole(u, e.target.value as UserRole)}
            onClick={(e) => e.stopPropagation()}
            aria-label={`Role of ${u.name}`}
            className="h-8 w-full rounded-lg border border-hairline bg-surface px-2 text-[0.85rem] font-semibold text-ink hover:border-hairline-strong focus:border-brand focus:outline-none"
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABELS[r]}
              </option>
            ))}
          </select>
        ),
      },
      { id: 'leads', label: 'Leads', width: 200, value: leads },
      { id: 'joined', label: 'Joined', width: 130, value: (u) => when(u.createdAt), sortValue: (u) => u.createdAt || '', align: 'right' },
      { id: 'seen', label: 'Last signed in', width: 140, value: (u) => when(u.lastLoginAt), sortValue: (u) => u.lastLoginAt || '', align: 'right' },
    ],
    // pickRole only reads setters, which never change
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const exportShown = () => {
    downloadCsvFile(sheetToCsv(columns, processedUsers), 'kaziranga_members.csv');
    toast.success('Export ready', `${processedUsers.length} ${processedUsers.length === 1 ? 'member' : 'members'} downloaded.`);
  };
  const copyEmails = async () => {
    const emails = Array.from(new Set(processedUsers.map((u) => u.email).filter(Boolean)));
    if (!emails.length) return;
    await navigator.clipboard.writeText(emails.join(', '));
    toast.success(`${emails.length} email ${emails.length === 1 ? 'address' : 'addresses'} copied`);
  };

  const filtered = roleFilter !== 'ALL' || regionFilter !== 'ALL' || levelFilter !== 'ALL';
  const empty = <EmptyState icon={<UsersRound />} title="No members found" description="No one matches the search or filters." />;
  const shown = processedUsers.length;

  return (
    <div {...(wide ? { 'data-sheet-manager': '' } : {})} className="space-y-4">
      {successMsg && (
        <div className="flex items-center justify-between rounded-2xl border border-signal-live/25 bg-signal-live/10 p-3 text-caption text-signal-live">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {successMsg}
          </span>
          <button onClick={() => setSuccessMsg(null)} className="font-bold">
            Dismiss
          </button>
        </div>
      )}

      {/* One row: the title on the left; filters, how many, and what to do with them on the right. */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h1 className="mr-auto font-display text-title-lg font-extrabold text-ink">{title}</h1>
        <FilterDropdown<RoleFilter>
          label="Role"
          value={roleFilter}
          onChange={setRoleFilter}
          options={[{ id: 'ALL', label: 'Every role' }, ...ROLES.map((r) => ({ id: r as RoleFilter, label: ROLE_LABELS[r] }))]}
        />
        {availableRegions.length > 1 && (
          <FilterDropdown label="Region" value={regionFilter} onChange={setRegionFilter} options={[{ id: 'ALL', label: 'Every region' }, ...availableRegions.map((r) => ({ id: r, label: r }))]} />
        )}
        {availableLevels.length > 1 && (
          <FilterDropdown label="Level" value={levelFilter} onChange={setLevelFilter} options={[{ id: 'ALL', label: 'Every level' }, ...availableLevels.map((l) => ({ id: l, label: l }))]} />
        )}
        <span className="flex items-center gap-1 pl-1 text-[0.85rem] text-ink-muted" aria-live="polite">
          <span className="nums">{shown === users.length ? (users.length >= RECENT_ROWS ? `Latest ${users.length}, the rest are in Supabase` : `${users.length} members`) : `${shown} of ${users.length}`}</span>
          {filtered && (
            <button
              type="button"
              onClick={() => {
                setRoleFilter('ALL');
                setRegionFilter('ALL');
                setLevelFilter('ALL');
              }}
              className="ml-1 inline-flex h-9 items-center gap-1 rounded-[8px] px-3 font-semibold text-ink hover:bg-surface-sunken"
            >
              <X className="h-3.5 w-3.5" aria-hidden /> Clear
            </button>
          )}
        </span>
        <Button variant="ghost" size="icon" onClick={copyEmails} disabled={!shown} aria-label="Copy everyone's email" title="Copy everyone's email">
          <Copy className="h-4 w-4" />
        </Button>
        <Button variant="secondary" size="sm" onClick={exportShown} disabled={!shown} leftIcon={<Download className="h-4 w-4" />}>
          Export
        </Button>
      </div>

      {wide ? (
        <div className="flex min-h-0 flex-1 flex-col">
          <DataSheet columns={columns} rows={processedUsers} rowKey={(u) => u.uid} caption="Members" empty={empty} />
        </div>
      ) : (
        <DataTable
          columns={[
            {
              id: 'user',
              header: 'User',
              primary: true,
              sortValue: (u) => u.name,
              cell: (u) => (
                <div className="min-w-0">
                  <div className="truncate font-display font-bold text-ink">{u.name}</div>
                  <div className="truncate font-mono text-micro text-ink-faint">{u.email}</div>
                </div>
              ),
            },
            {
              id: 'academics',
              header: 'Academics',
              cell: (u) => (
                <div className="min-w-0">
                  <div className="truncate text-ink">{u.programme || 'Not given'}</div>
                  <div className="truncate text-micro text-ink-faint">{[u.level, u.region, u.phone].filter(Boolean).join(' · ') || '—'}</div>
                </div>
              ),
            },
            { id: 'role', header: 'Role', cell: (u) => <RoleBadge role={u.role} /> },
          ]}
          rows={processedUsers}
          rowKey={(u) => u.uid}
          caption="Members"
          actions={(u) => (
            <Button size="sm" variant="outline" onClick={() => handleOpenModal(u)} rightIcon={<ArrowUpRight className="h-3.5 w-3.5" />}>
              Change role
            </Button>
          )}
          empty={empty}
        />
      )}

      {/* Community head or RC (or a phone's Change role): the window, to pick what they lead. */}
      {targetUser && !quick && <RoleModal targetUser={targetUser} change={change} />}

      {/* Member, Admin or Super Admin from the sheet: one line to confirm. */}
      <ConfirmModal
        isOpen={!!targetUser && quick}
        onClose={() => {
          setTargetUser(null);
          setQuick(false);
        }}
        onConfirm={async () => {
          await handleConfirmRoleChange();
          setQuick(false);
        }}
        isLoading={isUpdating}
        variant={currentUser?.uid === targetUser?.uid ? 'danger' : 'primary'}
        title={targetUser ? `Change ${targetUser.name}'s role to ${ROLE_LABELS[selectedRole]}?` : ''}
        message={
          currentUser?.uid === targetUser?.uid
            ? 'This is your own account: you will lose what your current role lets you do, right away.'
            : `They will be told, and the change is kept in the activity log.`
        }
        confirmText="Change role"
      />
    </div>
  );
};

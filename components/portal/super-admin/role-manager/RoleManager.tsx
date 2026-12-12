'use client';

import React from 'react';
import { UserProfile } from '@/types/portal';
import { ArrowUpRight, CheckCircle2, UsersRound } from 'lucide-react';
import { Button } from '@/components/portal/ui/Button';
import { DataTable } from '@/components/portal/ui/DataTable';
import { EmptyState } from '@/components/portal/ui/EmptyState';
import { RoleBadge } from './RoleBadge';
import { RoleModal } from './RoleModal';
import { UserFilters } from './UserFilters';
import { useRoleChange } from './useRoleChange';
import { useUserDirectory } from './useUserDirectory';

interface RoleManagerProps {
  users: UserProfile[];
  onRoleUpdated?: () => void;
}

export const RoleManager: React.FC<RoleManagerProps> = ({ users, onRoleUpdated }) => {
  const directory = useUserDirectory(users);
  const { processedUsers } = directory;
  const change = useRoleChange(onRoleUpdated);
  const { targetUser, successMsg, setSuccessMsg, handleOpenModal } = change;

  return (
    <div className="space-y-4">
      {/* Success Notification Banner */}
      {successMsg && (
        <div className="p-4 rounded-2xl bg-signal-live/10 border border-signal-live/25 text-signal-live text-caption flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-signal-live shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button
            onClick={() => setSuccessMsg(null)}
            className="text-signal-live font-bold text-caption"
          >
            Dismiss
          </button>
        </div>
      )}

      <UserFilters totalCount={users.length} directory={directory} />

      <DataTable
        columns={[
          {
            id: 'user',
            header: 'User',
            primary: true,
            sortValue: (u) => u.name,
            cell: (u) => (
              <div className="min-w-0">
                <div className="font-display font-bold text-ink truncate">{u.name}</div>
                <div className="font-mono text-micro text-ink-faint truncate">{u.email}</div>
              </div>
            ),
          },
          {
            id: 'academics',
            header: 'Academics',
            sortValue: (u) => u.programme || '',
            cell: (u) => (
              <div className="min-w-0">
                <div className="text-ink truncate">{u.programme || 'Not provided'}</div>
                <div className="text-micro text-ink-faint truncate">
                  {[u.level, u.region, u.phone].filter(Boolean).join(' · ') || '—'}
                </div>
              </div>
            ),
          },
          {
            id: 'role',
            header: 'Role',
            sortValue: (u) => u.role,
            cell: (u) => <RoleBadge role={u.role} />,
          },
        ]}
        rows={processedUsers}
        rowKey={(u) => u.uid}
        caption="Member directory"
        actions={(u) => (
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleOpenModal(u)}
            rightIcon={<ArrowUpRight className="w-3.5 h-3.5" />}
          >
            Change role
          </Button>
        )}
        empty={
          <EmptyState
            icon={<UsersRound />}
            title="No members found"
            description="No accounts match the current search or role filter."
          />
        }
      />

      {/* Role Manager Modal */}
      {targetUser && <RoleModal targetUser={targetUser} change={change} />}
    </div>
  );
};

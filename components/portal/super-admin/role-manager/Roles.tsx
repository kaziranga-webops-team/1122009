'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { UserProfile } from '@/types/portal';
import { isMockMode } from '@/lib/core/mode';
import { mockStore } from '@/lib/portal/firebase/mockStore';
import { RoleManager } from '@/components/portal/super-admin/role-manager/RoleManager';
import { SuperAdminNavTabs } from '@/components/portal/super-admin/SuperAdminNavTabs';
import { watchProfiles } from '@/lib/portal/db/people';

export function Roles() {
  const { user } = useAuth();
  const router = useRouter();

  const [activeUsers, setActiveUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user && user.role !== 'SUPER_ADMIN') {
      router.replace('/dashboard');
      return;
    }

    setLoading(true);

    const updateActiveUsers = () => {
      if (isMockMode) {
        const filtered = mockStore.getUsers().filter((u) => !u.isAccessRevoked);
        setActiveUsers(filtered);
        setLoading(false);
      }
    };

    if (isMockMode) {
      updateActiveUsers();
      const unsubscribeMock = mockStore.subscribe(() => {
        updateActiveUsers();
      });
      return () => unsubscribeMock();
    } else {
      const unsubscribeUsers = watchProfiles(
        (all) => {
          setActiveUsers(all.filter((u) => !u.isAccessRevoked));
          setLoading(false);
        },
        (err) => {
          console.error('[SuperAdminRolesPage] could not load members:', err);
          setLoading(false);
        },
      );
      return () => unsubscribeUsers();
    }
  }, [user, router]);

  if (!user || user.role !== 'SUPER_ADMIN') return null;

  return (
    <div className="space-y-4">
      <SuperAdminNavTabs />
      {loading ? (
        <div className="p-8 text-center text-caption text-ink-faint">
          Loading members…
        </div>
      ) : (
        <RoleManager title="Members & roles" users={activeUsers} />
      )}
    </div>
  );
}

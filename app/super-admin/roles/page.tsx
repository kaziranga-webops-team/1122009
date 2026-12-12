'use client';
export const dynamic = 'force-dynamic';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { UserProfile } from '@/types/portal';
import { isMockMode, db } from '@/lib/core/firebase';
import { mockStore } from '@/lib/portal/firebase/mockStore';
import { collection, onSnapshot } from 'firebase/firestore';
import { RoleManager } from '@/components/portal/super-admin/role-manager/RoleManager';
import { SuperAdminNavTabs } from '@/components/portal/super-admin/SuperAdminNavTabs';
import { SectionHeading } from '@/components/portal/ui/Section';

export default function ClassicSuperAdminRolesPage() {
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
      const unsubscribeUsers = onSnapshot(
        collection(db, 'users'),
        (userSnap) => {
          const list: UserProfile[] = [];
          userSnap.forEach((d) => {
            const u = { uid: d.id, ...d.data() } as UserProfile;
            if (!u.isAccessRevoked) {
              list.push(u);
            }
          });
          setActiveUsers(list);
          setLoading(false);
        },
        (err) => {
          console.error('[SuperAdminRolesPage] Firestore users snapshot error:', err);
          setLoading(false);
        },
      );
      return () => unsubscribeUsers();
    }
  }, [user, router]);

  if (!user || user.role !== 'SUPER_ADMIN') return null;

  return (
    <div className="space-y-6">
      <SuperAdminNavTabs />
      <SectionHeading
        title="Members & roles"
        size="lg"
        as="h1"
        description="Members who have signed in via the house allocation sheet. Change a role from their row."
      />

      {loading ? (
        <div className="p-8 text-center text-caption text-ink-faint">
          Loading members…
        </div>
      ) : (
        <RoleManager users={activeUsers} />
      )}
    </div>
  );
}

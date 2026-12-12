'use client';

import { AdminNavTabs } from '@/components/portal/admin/AdminNavTabs';
import { AnnouncementBarEditor } from '@/components/portal/admin/AnnouncementBarEditor';
import { SectionHeading } from '@/components/portal/ui/Section';
import { EmptyState } from '@/components/portal/ui/EmptyState';
import { useAuth } from '@/context/AuthContext';

/**
 * The website bar (lib/content/announcementBar.ts): big news under the website's
 * navbar, at the top of the portal and on the Events page. The switch that
 * turns it all off is at the top right of the card. Super admins only.
 */
export default function AnnouncementBarPage() {
  const { user } = useAuth();
  return (
    <div>
      <AdminNavTabs />
      <div className="space-y-6">
        <SectionHeading title="Website bar" size="lg" as="h1" />
        {user?.role === 'SUPER_ADMIN' ? (
          <AnnouncementBarEditor />
        ) : (
          <EmptyState title="Not available to your role" description="The website bar is run by the super admins." />
        )}
      </div>
    </div>
  );
}

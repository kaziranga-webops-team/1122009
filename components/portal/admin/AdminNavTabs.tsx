'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { NavTabs } from '../layout/NavTabs';
import { useAuth } from '@/context/AuthContext';
import { hubFor, organiseItems } from '../layout/navConfig';

/**
 * The tab row at the top of a management page. For the super admin, the
 * screens of the place this page belongs to (Events, Announcements, People,
 * Website or Study zone: navConfig's SUPER_ADMIN_HUBS); for other
 * organisers, the Organise screens. Same list, same order, as the sidebar.
 */
export const AdminNavTabs: React.FC = () => {
  const { user } = useAuth();
  const pathname = usePathname() ?? '';
  const hub = hubFor(user?.role, pathname);
  return <NavTabs id={hub?.id ?? 'organise'} tabs={hub ? hub.tabs : organiseItems(user?.role)} />;
};

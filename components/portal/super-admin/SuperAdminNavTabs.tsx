'use client';

import React from 'react';
import { NavTabs } from '../layout/NavTabs';
import { SUPER_ADMIN_HUBS } from '../layout/navConfig';

/** The People screens, as tabs: the same list, in the same order, as the sidebar's People. */
export const SuperAdminNavTabs: React.FC = () => <NavTabs id="people" tabs={SUPER_ADMIN_HUBS.find((h) => h.id === 'people')!.tabs} />;

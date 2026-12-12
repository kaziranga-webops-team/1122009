'use client';

import { useMemo, useState } from 'react';
import type { UserProfile } from '@/types/portal';
import { ROLE_PRIORITY } from './constants';
import type { RoleFilter, SortOption } from './types';

/** The member directory's search, filters and sort, and the list they leave. */
export function useUserDirectory(users: UserProfile[]) {
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('ALL');
  const [regionFilter, setRegionFilter] = useState<string>('ALL');
  const [levelFilter, setLevelFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<SortOption>('default');

  // Dynamically compute unique regions from users list
  const availableRegions = useMemo(() => {
    const set = new Set<string>();
    users.forEach((u) => {
      if (u.region && u.region.trim()) set.add(u.region.trim());
    });
    return Array.from(set).sort();
  }, [users]);

  // Dynamically compute unique academic levels from users list
  const availableLevels = useMemo(() => {
    const set = new Set<string>();
    users.forEach((u) => {
      if (u.level && u.level.trim()) set.add(u.level.trim());
    });
    return Array.from(set).sort();
  }, [users]);

  const processedUsers = useMemo(() => {
    return users
      .filter((u) => {
        // Role filter
        if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;

        // Region filter
        if (
          regionFilter !== 'ALL' &&
          u.region?.toLowerCase().trim() !== regionFilter.toLowerCase().trim()
        )
          return false;

        // Level filter
        if (
          levelFilter !== 'ALL' &&
          u.level?.toLowerCase().trim() !== levelFilter.toLowerCase().trim()
        )
          return false;

        // Search filter
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase().trim();
        return (
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.role.toLowerCase().includes(q) ||
          (u.programme && u.programme.toLowerCase().includes(q)) ||
          (u.region && u.region.toLowerCase().includes(q)) ||
          (u.level && u.level.toLowerCase().includes(q)) ||
          (u.phone && u.phone.includes(q))
        );
      })
      .sort((a, b) => {
        switch (sortBy) {
          case 'default': {
            // Primary: Super Admin (1) -> Admin (2) -> Member (3)
            const roleDiff = (ROLE_PRIORITY[a.role] || 99) - (ROLE_PRIORITY[b.role] || 99);
            if (roleDiff !== 0) return roleDiff;
            // Secondary: Ascending order of email
            return a.email.toLowerCase().localeCompare(b.email.toLowerCase());
          }
          case 'email-asc':
            return a.email.toLowerCase().localeCompare(b.email.toLowerCase());
          case 'email-desc':
            return b.email.toLowerCase().localeCompare(a.email.toLowerCase());
          case 'name-asc':
            return a.name.toLowerCase().localeCompare(b.name.toLowerCase());
          case 'name-desc':
            return b.name.toLowerCase().localeCompare(a.name.toLowerCase());
          case 'role-asc': {
            const diff = (ROLE_PRIORITY[a.role] || 99) - (ROLE_PRIORITY[b.role] || 99);
            if (diff !== 0) return diff;
            return a.email.toLowerCase().localeCompare(b.email.toLowerCase());
          }
          case 'role-desc': {
            const diff = (ROLE_PRIORITY[b.role] || 99) - (ROLE_PRIORITY[a.role] || 99);
            if (diff !== 0) return diff;
            return a.email.toLowerCase().localeCompare(b.email.toLowerCase());
          }
          default:
            return 0;
        }
      });
  }, [users, searchQuery, roleFilter, regionFilter, levelFilter, sortBy]);

  return {
    searchQuery,
    setSearchQuery,
    roleFilter,
    setRoleFilter,
    regionFilter,
    setRegionFilter,
    levelFilter,
    setLevelFilter,
    sortBy,
    setSortBy,
    availableRegions,
    availableLevels,
    processedUsers,
  };
}

export type UserDirectory = ReturnType<typeof useUserDirectory>;

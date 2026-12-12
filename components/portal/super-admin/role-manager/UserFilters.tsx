import React from 'react';
import { Filter, ArrowUpDown, MapPin, GraduationCap } from 'lucide-react';
import { SearchInput } from '@/components/portal/ui/SearchInput';
import { FilterSelect } from '@/components/portal/ui/FilterSelect';
import { FilterToolbar } from '@/components/portal/ui/FilterToolbar';
import type { RoleFilter, SortOption } from './types';
import type { UserDirectory } from './useUserDirectory';

/** Controls Bar: Search, Role Filter & Sort Options */
export const UserFilters: React.FC<{ totalCount: number; directory: UserDirectory }> = ({ totalCount, directory }) => {
  const {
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
  } = directory;

  return (
    <FilterToolbar
      variant="bare"
      totalCount={totalCount}
      filteredCount={processedUsers.length}
      filterTitle="Filter & sort users"
      filterCount={
        (roleFilter !== 'ALL' ? 1 : 0) +
        (regionFilter !== 'ALL' ? 1 : 0) +
        (levelFilter !== 'ALL' ? 1 : 0) +
        (sortBy !== 'default' ? 1 : 0)
      }
      hasActiveFilters={
        roleFilter !== 'ALL' ||
        regionFilter !== 'ALL' ||
        levelFilter !== 'ALL' ||
        sortBy !== 'default' ||
        Boolean(searchQuery.trim())
      }
      onReset={() => {
        setRoleFilter('ALL');
        setRegionFilter('ALL');
        setLevelFilter('ALL');
        setSortBy('default');
        setSearchQuery('');
      }}
      search={
        <SearchInput
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search users by name, email, or department..."
          aria-label="Search users"
        />
      }
      filters={
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-micro font-display font-semibold text-ink-muted">
              Role
            </label>
            <FilterSelect
              value={roleFilter}
              onChange={(val) => setRoleFilter(val as RoleFilter)}
              options={[
                { value: 'ALL', label: 'All Roles' },
                { value: 'SUPER_ADMIN', label: 'Super Admins' },
                { value: 'ADMIN', label: 'Admins' },
                { value: 'RC', label: 'Regional Coordinators' },
                { value: 'COMMUNITY_HEAD', label: 'Community Heads' },
                { value: 'USER', label: 'Members' },
              ]}
              icon={<Filter />}
              ariaLabel="Filter users by role"
              containerClassName="w-full"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-hairline">
            <div className="space-y-1.5">
              <label className="block text-micro font-display font-semibold text-ink-muted">
                Academic Level
              </label>
              <FilterSelect
                value={levelFilter}
                onChange={setLevelFilter}
                options={[
                  { value: 'ALL', label: 'All Levels' },
                  ...availableLevels.map((lvl) => ({ value: lvl, label: lvl })),
                ]}
                icon={<GraduationCap />}
                ariaLabel="Filter users by academic level"
                containerClassName="w-full"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-micro font-display font-semibold text-ink-muted">
                Region
              </label>
              <FilterSelect
                value={regionFilter}
                onChange={setRegionFilter}
                options={[
                  { value: 'ALL', label: 'All Regions' },
                  ...availableRegions.map((reg) => ({ value: reg, label: reg })),
                ]}
                icon={<MapPin />}
                ariaLabel="Filter users by region"
                containerClassName="w-full"
              />
            </div>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-hairline">
            <label className="block text-micro font-display font-semibold text-ink-muted">
              Sort Order
            </label>
            <FilterSelect
              value={sortBy}
              onChange={(val) => setSortBy(val as SortOption)}
              options={[
                { value: 'default', label: 'Default (Role & Email A-Z)' },
                { value: 'email-asc', label: 'Email (A → Z)' },
                { value: 'email-desc', label: 'Email (Z → A)' },
                { value: 'name-asc', label: 'Name (A → Z)' },
                { value: 'name-desc', label: 'Name (Z → A)' },
              ]}
              icon={<ArrowUpDown />}
              ariaLabel="Sort users list"
              containerClassName="w-full"
            />
          </div>
        </div>
      }
    />
  );
};

import type { UserRole } from '@/types/portal';

export type SortOption =
  | 'default'
  | 'email-asc'
  | 'email-desc'
  | 'name-asc'
  | 'name-desc'
  | 'role-asc'
  | 'role-desc';
export type RoleFilter = 'ALL' | UserRole;

import type { UserRole } from '@/types/portal';

export const ROLE_PRIORITY: Record<UserRole, number> = {
  SUPER_ADMIN: 1,
  ADMIN: 2,
  RC: 3,
  COMMUNITY_HEAD: 4,
  USER: 5,
};

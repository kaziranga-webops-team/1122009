import type { UserRole } from '@/types/portal';
import { KZ } from '@/components/portal/fx/shared';

export const ROLE_STAMP: Record<UserRole, { word: string; color: string }> = {
  USER: { word: 'Member', color: KZ.marigold },
  COMMUNITY_HEAD: { word: 'Community head', color: KZ.gold },
  RC: { word: 'Regional coordinator', color: '#ff8a7a' },
  ADMIN: { word: 'House admin', color: KZ.marigold },
  SUPER_ADMIN: { word: 'Super admin', color: KZ.rani },
};

/** Gold-leaf gradient for the leader's pass (clipped to the text). */
export const GOLD = 'linear-gradient(100deg,#b8862b 0%,#f7dc8a 35%,#c9952f 55%,#f3d27a 75%,#a8781f 100%)';

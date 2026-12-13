import type { ReactNode } from 'react';
import type { UserRole } from '@/types/portal';

export interface AccountCardUser {
  name: string;
  email?: string;
  role: UserRole;
  region?: string;
  rcRegion?: string;
  level?: string;
  programme?: string;
  /** Academic term from the allocation sheet, e.g. "26DS". */
  term?: string;
  /** ISO date: "member since". */
  createdAt?: string;
  avatarUrl?: string;
  uid?: string;
  /** Council title from the council list, e.g. "House Secretary". */
  councilTitle?: string;
  /** Council year, e.g. "2026-27". */
  tenure?: string;
  /** Communities they run (slugs), for a community head. */
  communitySlugs?: string[];
  /** Leadership seat: house leadership in the council list, or an admin. */
  leadership?: boolean;
}

export interface AccountLink {
  label: ReactNode;
  href?: string;
  onClick?: () => void;
  icon?: ReactNode;
  danger?: boolean;
}

export interface AccountCardProps {
  user: AccountCardUser;
  flippable?: boolean;
  tilt?: boolean;
  /** Account-menu rows under the pass. */
  links?: AccountLink[];
  /** Anything else under the pass (e.g. a theme toggle row). */
  footer?: ReactNode;
  /** The offset-print signature shadow (default on). */
  signature?: boolean;
  className?: string;
}

/** Which face the pass shows: more detail as the rank goes up. */
export type Rank = 'member' | 'head' | 'rc' | 'leader';

import type { Registration, UserProfile } from '@/types/portal';

/** A member no longer on the access list, with the registrations kept from their time in the house. */
export interface ArchivedUserEntry {
  user: UserProfile;
  hasEventHistory: boolean;
  registrationCount: number;
  registrations: Registration[];
}

export type HistoryFilter = 'ALL' | 'WITH_EVENTS' | 'NO_EVENTS';

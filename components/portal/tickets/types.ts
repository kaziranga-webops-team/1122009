import type { Registration } from '@/types/portal';

export type TicketViewMode = 'cards' | 'agenda';

export type TicketStatusFilter = 'ALL' | 'CONFIRMED' | 'PENDING';

/** Registrations under one festival (or the trailing "Other events" group). */
export interface TicketGroup {
  id: string;
  label: string;
  items: Registration[];
}

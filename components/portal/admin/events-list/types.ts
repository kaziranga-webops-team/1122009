import type { EventItem } from '@/types/portal';

/** A festival's events (or the trailing "Other Events" bucket) as shown in the list. */
export interface EventGroupBucket {
  id: string;
  label: string;
  items: EventItem[];
}

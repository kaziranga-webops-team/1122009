import { eventHref } from '@/components/portal/home/blocks/utils';
import { shareLink } from '@/lib/core/share';
import type { EventItem } from '@/types/portal';

/** Share an event's own page. Only the event is shared, never the member's name or booking number. */
export const shareEvent = (event: EventItem, text: string) => shareLink({ title: event.name, text, path: eventHref(event) });

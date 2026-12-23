import { Clock, MapPin } from 'lucide-react';
import { DateStamp, TicketCard } from '@/components/kz/TicketCard';
import { PosterImage } from '@/components/portal/events/PosterImage';
import { formatDateWith, toDate } from '@/lib/portal/utils/safeDate';
import type { EventItem } from '@/types/portal';
import { bookingNo, placeOf } from './ticketInfo';

/** The forest green the full ticket is always shown on. */
export const PASS_GROUND = '#0f5e48';
const timeFmt = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' });

/**
 * A member's own ticket: the Events page's ticket card with their name and
 * booking ID along the bottom. The one ticket for both the congratulations
 * screen and "Your ticket" in My registrations.
 */
export function EventPass({ event, name, teamName, registrationId }: { event: EventItem; name: string; teamName?: string | null; registrationId: string }) {
  const time = formatDateWith(timeFmt, event.startDateTime);
  return (
    <TicketCard
      stock="marigold"
      paper={PASS_GROUND}
      poster={
        <div className="relative aspect-[4/3]">
          <PosterImage src={event.coverImageUrl} width={640} />
        </div>
      }
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="kz-serif min-w-0 text-[1.2rem] leading-snug text-[#1c130c]">{event.name}</h3>
        <DateStamp date={toDate(event.startDateTime)} className="shrink-0" />
      </div>
      <ul className="mt-2 space-y-1 text-[0.9rem] text-[#1c130c]/75">
        {time && (
          <li className="flex items-center gap-2">
            <Clock size={15} className="shrink-0" aria-hidden /> {time}
          </li>
        )}
        <li className="flex items-center gap-2">
          <MapPin size={15} className="shrink-0" aria-hidden /> <span className="min-w-0 truncate">{placeOf(event)}</span>
        </li>
      </ul>
      {/* Whose ticket it is, on its own line like the name written on a real one. */}
      <dl className="mt-3 flex items-end justify-between gap-4 border-t-[1.5px] border-dashed border-[#1c130c]/20 pt-3 text-[#1c130c]">
        <div className="min-w-0">
          <dt className="sr-only">Name</dt>
          <dd className="truncate text-[0.95rem] font-bold">{name}</dd>
          {teamName && <dd className="truncate text-[0.85rem] text-[#1c130c]/75">Team {teamName}</dd>}
        </div>
        <div className="shrink-0 text-right">
          <dt className="sr-only">Booking ID</dt>
          <dd className="font-[family-name:var(--kz-f-sign)] text-[0.8rem] text-[#1c130c]/75">{bookingNo(registrationId)}</dd>
        </div>
      </dl>
    </TicketCard>
  );
}

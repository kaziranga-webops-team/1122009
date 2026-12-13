'use client';

import type { EventItem, Registration } from '@/types/portal';
import { BrandSeal } from '@/components/portal/layout/Sidebar';
import { GamosaBorder } from '@/components/portal/patterns/Bands';
import { DateStamp, TICKET_STOCK, type TicketStock } from '@/components/kz/TicketCard';

/** A small, steady number from a string: the same ID always gives the same ticket. */
function hashOf(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** The booking number printed on the stub: the registration's ID, short and upper case. */
export const bookingNo = (id: string) => id.replace(/[^a-z0-9]/gi, '').slice(0, 8).toUpperCase();

/** Bar widths (1 to 3) for the decorative barcode, drawn from the ID. */
export function barsFor(id: string, count = 46): number[] {
  let x = hashOf(id) || 1;
  return Array.from({ length: count }, () => {
    // xorshift: cheap, steady, good enough for stripes
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return 1 + ((x >>> 0) % 3);
  });
}

const STOCKS: TicketStock[] = ['marigold', 'pink', 'sky', 'mint'];

const ist = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', ...o });

/** Where it happens, as a person would say it. */
function placeOf(event: EventItem): string {
  if (event.venueType === 'LINK' || /^https?:\/\//i.test(event.venue || '')) {
    try {
      return `Online · ${new URL(event.venue).hostname.replace(/^www\./, '')}`;
    } catch {
      return 'Online';
    }
  }
  return event.venue || 'To be announced';
}

/**
 * A registration as a single-screen cinema ticket, kept for the fun of it:
 * printed on one of the house's ticket papers, a gamosa border along the
 * top, the event's date stamped on, and a stub with the house seal, a
 * booking number and a barcode drawn from the registration. It is a
 * keepsake: nobody checks it at the door.
 *
 * The ticket is paper, so it keeps its own colours in dark mode too.
 */
export function EventTicket({ reg, event }: { reg: Registration; event: EventItem }) {
  const stock = TICKET_STOCK[STOCKS[hashOf(reg.id) % STOCKS.length]];
  const start = event.startDateTime ? new Date(event.startDateTime) : null;
  const valid = start && !Number.isNaN(start.getTime()) ? start : null;
  const who = reg.teamName ? `Team ${reg.teamName}` : reg.registrationType === 'TEAM' ? 'Team' : 'Solo';

  return (
    <div className="rounded-[22px] bg-[#0f5e48] p-4 sm:p-5">
      <article
        aria-label={`Ticket for ${event.name}`}
        className="overflow-hidden rounded-[16px] bg-[#fffdf8] text-[#1c130c] shadow-[0_18px_30px_-20px_rgba(0,0,0,0.6)]"
      >
        <GamosaBorder size="sm" />

        {/* the face */}
        <div className="px-5 pb-4 pt-4">
          <div className="flex items-center gap-2.5">
            <BrandSeal className="h-8 w-8" />
            <span className="text-[0.8rem] font-semibold text-[#5e4a35]">Kaziranga House</span>
          </div>
          <h3 className="mt-3 font-display text-[1.45rem] font-extrabold leading-tight">{event.name}</h3>

          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-[0.9rem]">
            <div>
              <dt className="text-[0.75rem] text-[#5e4a35]">Date</dt>
              <dd className="mt-1">{valid ? <DateStamp date={valid} /> : 'To be announced'}</dd>
            </div>
            <div>
              <dt className="text-[0.75rem] text-[#5e4a35]">Time</dt>
              <dd className="mt-1 font-semibold">{valid ? ist({ hour: 'numeric', minute: '2-digit' }).format(valid) : '–'}</dd>
            </div>
            <div>
              <dt className="text-[0.75rem] text-[#5e4a35]">Name</dt>
              <dd className="mt-0.5 break-words font-semibold">{reg.nameSnapshot || '–'}</dd>
            </div>
            <div>
              <dt className="text-[0.75rem] text-[#5e4a35]">Entry</dt>
              <dd className="mt-0.5 truncate font-semibold">{who}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-[0.75rem] text-[#5e4a35]">Place</dt>
              <dd className="mt-0.5 break-words font-semibold">{placeOf(event)}</dd>
            </div>
          </dl>
        </div>

        {/* the tear line, notched at both edges, in the ticket's paper colour */}
        <div aria-hidden="true" className="relative h-3" style={{ background: stock }}>
          <span className="absolute inset-x-5 top-1/2 border-t-[1.5px] border-dashed border-[#1c130c]/25" />
          <span className="absolute -left-2.5 top-1/2 h-5 w-5 -translate-y-1/2 rounded-full bg-[#0f5e48]" />
          <span className="absolute -right-2.5 top-1/2 h-5 w-5 -translate-y-1/2 rounded-full bg-[#0f5e48]" />
        </div>

        {/* the stub */}
        <div className="px-5 pb-4 pt-4" style={{ background: `color-mix(in srgb, ${stock} 35%, #fffdf8)` }}>
          <div aria-hidden="true" className="flex h-12 items-stretch justify-center gap-[2px]">
            {barsFor(reg.id).map((w, i) => (
              <span key={i} className={i % 2 ? 'bg-transparent' : 'bg-[#1c130c]'} style={{ width: w * 2 }} />
            ))}
          </div>
          <p className="mt-2 text-center font-mono text-[0.8rem] tracking-[0.2em]">No. {bookingNo(reg.id)}</p>
          <p className="mt-2 text-center text-[0.75rem] text-[#5e4a35]">A keepsake from the house. You don&apos;t need it to get in.</p>
        </div>
      </article>
    </div>
  );
}

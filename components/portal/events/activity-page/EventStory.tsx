'use client';

import React from 'react';
import type { EventItem } from '@/types/portal';
import { ResultsPanel } from '@/components/portal/events/ResultsPanel';
import { getOptimizedImageUrl } from '@/lib/portal/utils/imageFormatter';
import { SafeDescription } from './SafeDescription';

function SectionHeading({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="kz-serif text-[1.55rem] leading-tight text-ink sm:text-[1.75rem]">
      {children}
    </h2>
  );
}

/**
 * What an event is, read top to bottom right under its facts: results
 * first once they are out (that is what people come back for), then what
 * it is about and how it runs, round by round, then its guests.
 *
 * Rounds really are a sequence, so they are numbered: each round is a step
 * on a red thread, its number in a gold-ringed seal, its name in the
 * display face, when it happens and what happens in it.
 */
export function EventStory({ event }: { event: EventItem }) {
  const rounds = (event.rounds ?? []).filter((r) => r.name.trim());
  const guests = event.hasGuests ? (event.guests ?? []).filter((g) => g.name) : [];

  return (
    <div className="space-y-12">
      {event.winner && <ResultsPanel event={event} />}

      <section aria-labelledby="ev-about" className="space-y-4">
        <SectionHeading id="ev-about">About the event</SectionHeading>
        <SafeDescription
          html={event.description}
          className="prose max-w-[64ch] break-words text-[1.02rem] leading-[1.75] text-ink dark:prose-invert
            prose-p:my-3 prose-headings:font-display prose-headings:font-normal prose-headings:text-ink
            prose-a:text-event-accent prose-strong:text-ink prose-li:my-1 prose-li:marker:text-event-accent"
        />
      </section>

      {rounds.length > 0 && (
        <section aria-labelledby="ev-rounds" className="space-y-5">
          <SectionHeading id="ev-rounds">
            {rounds.length === 1 ? 'How it runs' : `How it runs, in ${rounds.length} rounds`}
          </SectionHeading>
          <ol className="relative">
            {rounds.map((r, i) => (
              <li key={r.id || i} className="relative flex gap-4 pb-7 last:pb-0">
                {/* the red thread joining one round to the next */}
                {i < rounds.length - 1 && (
                  <span aria-hidden className="absolute left-[1.15rem] top-10 bottom-0 w-[2px] bg-event-accent/30" />
                )}
                <span
                  aria-hidden
                  className="kz-serif relative grid h-[2.3rem] w-[2.3rem] shrink-0 place-items-center rounded-full bg-event-accent text-[1.05rem] leading-none text-event-accent-contrast ring-[3px] ring-surface outline outline-2 outline-[rgb(var(--brass-light))]"
                >
                  {i + 1}
                </span>
                <div className="min-w-0 pt-0.5">
                  <h3 className="text-[1.05rem] font-bold leading-snug text-ink">
                    <span className="sr-only">Round {i + 1}: </span>
                    {r.name}
                  </h3>
                  {r.when && <p className="mt-0.5 text-[0.85rem] font-semibold text-event-accent">{r.when}</p>}
                  {r.detail && <p className="mt-1.5 max-w-[60ch] text-[0.95rem] leading-relaxed text-ink">{r.detail}</p>}
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      {guests.length > 0 && (
        <section aria-labelledby="ev-guests" className="space-y-4">
          <SectionHeading id="ev-guests">Guests</SectionHeading>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {guests.map((guest, gIdx) => (
              <li key={guest.id || gIdx} className="flex gap-3.5">
                {guest.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={getOptimizedImageUrl(guest.photoUrl) || guest.photoUrl}
                    alt=""
                    className="h-14 w-14 shrink-0 rounded-[10px] object-cover ring-2 ring-[rgb(var(--brass-light))] ring-offset-2 ring-offset-surface"
                  />
                ) : (
                  <span
                    className="kz-serif grid h-14 w-14 shrink-0 place-items-center rounded-[10px] bg-event-accent/15 text-[1.3rem] text-event-accent ring-2 ring-[rgb(var(--brass-light))] ring-offset-2 ring-offset-surface"
                    aria-hidden
                  >
                    {guest.name.charAt(0).toUpperCase()}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="font-bold text-ink">{guest.name}</p>
                  {guest.designation && <p className="text-[0.85rem] text-ink-muted">{guest.designation}</p>}
                  {guest.about && <p className="mt-1.5 text-[0.88rem] leading-relaxed text-ink-muted">{guest.about}</p>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

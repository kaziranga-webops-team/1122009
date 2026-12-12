'use client';

import React from 'react';
import type { EventItem } from '@/types/portal';
import { EventStatusBadge } from '@/components/portal/events/EventStatusBadge';
import { ResultsPanel } from '@/components/portal/events/ResultsPanel';
import { Burst } from '@/components/kz/Motifs';
import { Calendar, MapPin, Users, FileText, ExternalLink } from 'lucide-react';
import { getOptimizedImageUrl } from '@/lib/portal/utils/imageFormatter';
import { formatDate } from '@/lib/portal/utils/formatDate';
import { SafeDescription } from './SafeDescription';
import { formatText } from './utils';

interface ActivityDetailsProps {
  event: EventItem;
  poster: string | null;
  setPosterFailed: (failed: boolean) => void;
  category: string;
  venueHref: string | null;
}

/** What the activity is: the poster, name, when and where, results, description and guests. */
export function ActivityDetails({ event, poster, setPosterFailed, category, venueHref }: ActivityDetailsProps) {
  return (
    <article className="min-w-0 space-y-8">
      <div className="aspect-[16/8] max-h-[22rem] w-full overflow-hidden rounded-2xl bg-surface-sunken">
        {poster ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={poster} alt="" className="h-full w-full object-cover" onError={() => setPosterFailed(true)} />
        ) : (
          <div className="relative h-full w-full overflow-hidden bg-[rgb(var(--marigold))]">
            <Burst className="absolute -inset-1/4 h-[150%] w-[150%] opacity-40" />
          </div>
        )}
      </div>

      <header className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <EventStatusBadge status={event.status} registrationDeadline={event.registrationDeadline} />
          {category && <span className="rounded-full bg-surface-sunken px-2.5 py-1 text-caption text-ink-muted">{category}</span>}
        </div>
        <h1 className="font-display text-[clamp(1.9rem,3.2vw,2.7rem)] leading-[1.1] text-ink [overflow-wrap:anywhere]">{event.name}</h1>
        <ul className="flex flex-wrap gap-x-6 gap-y-2.5 text-body text-ink-muted">
          <li className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-ink-faint" aria-hidden />
            {formatDate(event.startDateTime)}
          </li>
          <li className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-ink-faint" aria-hidden />
            {venueHref ? (
              <a href={venueHref} target="_blank" rel="noopener noreferrer" className="text-brand underline-offset-4 hover:underline">
                Online
              </a>
            ) : (
              event.venue || 'Venue to be announced'
            )}
          </li>
          <li className="flex items-center gap-2">
            <Users className="h-4 w-4 text-ink-faint" aria-hidden />
            {formatText(event)}
          </li>
        </ul>
      </header>

      <ResultsPanel event={event} />

      <section aria-labelledby="about" className="space-y-3">
        <h2 id="about" className="text-title text-ink">About</h2>
        <SafeDescription
          html={event.description}
          className="prose prose-sm max-w-none break-words text-body leading-relaxed text-ink-muted dark:prose-invert
            prose-headings:font-display prose-headings:font-normal prose-headings:text-ink prose-a:text-brand prose-strong:text-ink"
        />
        {event.rulebookUrl && (
          <a
            href={event.rulebookUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-10 items-center gap-2 text-caption font-semibold text-brand hover:underline"
          >
            <FileText className="h-4 w-4" aria-hidden />
            Read the rulebook
            <ExternalLink className="h-3.5 w-3.5" aria-hidden />
          </a>
        )}
      </section>

      {event.hasGuests && event.guests && event.guests.length > 0 && (
        <section aria-labelledby="guests" className="space-y-3">
          <h2 id="guests" className="text-title text-ink">Guests</h2>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {event.guests.map((guest, gIdx) => (
              <li key={guest.id || gIdx} className="flex gap-3 rounded-xl border border-hairline bg-surface-raised p-4">
                {guest.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={getOptimizedImageUrl(guest.photoUrl) || guest.photoUrl} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover" />
                ) : (
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-soft font-display text-brand" aria-hidden>
                    {guest.name ? guest.name.charAt(0).toUpperCase() : '?'}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="font-semibold text-ink">{guest.name}</p>
                  {guest.designation && <p className="text-caption text-ink-muted">{guest.designation}</p>}
                  {guest.about && <p className="mt-1.5 text-caption leading-relaxed text-ink-muted">{guest.about}</p>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}

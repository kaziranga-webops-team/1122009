'use client';

import type { EventItem } from '@/types/portal';

/** Calendar links for an activity: a Google Calendar URL, or an .ics file for Apple and Outlook. */

function formatGoogleCalendarDate(d: string | Date): string {
  const date = new Date(d);
  return date.toISOString().replace(/-|:|\.\d+/g, '');
}

export function generateGoogleCalendarUrl(event: EventItem): string {
  const start = formatGoogleCalendarDate(event.startDateTime);
  const end = formatGoogleCalendarDate(
    event.endDateTime || new Date(new Date(event.startDateTime).getTime() + 2 * 60 * 60 * 1000)
  );
  const title = encodeURIComponent(event.name);
  const details = encodeURIComponent(
    `Kaziranga House Intra-House Event: ${event.name}\n${typeof window !== 'undefined' ? window.location.href : ''}`
  );
  const location = encodeURIComponent(event.venue || 'Kaziranga House, IIT Madras');
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${start}/${end}&details=${details}&location=${location}`;
}

export function downloadIcsFile(event: EventItem) {
  const start = formatGoogleCalendarDate(event.startDateTime);
  const end = formatGoogleCalendarDate(
    event.endDateTime || new Date(new Date(event.startDateTime).getTime() + 2 * 60 * 60 * 1000)
  );
  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Kaziranga House//Event Arena//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${event.id}-${Date.now()}@kaziranga-arena`,
    `DTSTAMP:${formatGoogleCalendarDate(new Date())}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${event.name.replace(/,/g, '\\,')}`,
    `DESCRIPTION:Kaziranga House Event: ${event.name.replace(/,/g, '\\,')}`,
    `LOCATION:${(event.venue || 'Kaziranga House, IIT Madras').replace(/,/g, '\\,')}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${event.name.toLowerCase().replace(/[^a-z0-9]/g, '_')}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

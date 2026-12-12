'use client';

import React from 'react';
import type { EventItem } from '@/types/portal';
import { Button } from '@/components/portal/ui/Button';
import type { useToast } from '@/components/portal/ui/Toast';
import { Share2, CalendarPlus } from 'lucide-react';
import { generateGoogleCalendarUrl, downloadIcsFile } from './calendar';

interface ShareAndCalendarProps {
  event: EventItem;
  toast: ReturnType<typeof useToast>;
  showCalendarMenu: boolean;
  setShowCalendarMenu: React.Dispatch<React.SetStateAction<boolean>>;
}

/** Share the activity, or add it to Google, Apple or Outlook calendars. */
export function ShareAndCalendar({ event, toast, showCalendarMenu, setShowCalendarMenu }: ShareAndCalendarProps) {
  const handleShare = async () => {
    if (!event) return;
    const shareData = {
      title: event.name,
      text: `Check out ${event.name} on the Kaziranga House portal`,
      url: window.location.href,
    };
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share(shareData);
      } catch {
        // cancelled or dismissed
      }
    } else {
      await navigator.clipboard.writeText(window.location.href);
      toast.success('Link copied', 'Paste it anywhere to share this event.');
    }
  };

  return (
    <div className="flex items-center gap-1 border-t border-hairline pt-3">
      <Button variant="ghost" size="sm" leftIcon={<Share2 className="h-4 w-4" />} onClick={handleShare}>
        Share
      </Button>
      <div className="relative">
        <Button
          variant="ghost"
          size="sm"
          leftIcon={<CalendarPlus className="h-4 w-4" />}
          aria-expanded={showCalendarMenu}
          onClick={() => setShowCalendarMenu((prev) => !prev)}
        >
          Add to calendar
        </Button>
        {showCalendarMenu && (
          <div className="absolute bottom-full left-0 z-30 mb-2 w-52 rounded-xl border border-hairline bg-surface-overlay p-1.5 shadow-e-3">
            <a
              href={generateGoogleCalendarUrl(event)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setShowCalendarMenu(false)}
              className="flex min-h-10 items-center rounded-lg px-3 text-caption font-semibold text-ink hover:bg-surface-sunken"
            >
              Google Calendar
            </a>
            <button
              type="button"
              onClick={() => {
                setShowCalendarMenu(false);
                downloadIcsFile(event);
              }}
              className="flex min-h-10 w-full items-center rounded-lg px-3 text-left text-caption font-semibold text-ink hover:bg-surface-sunken"
            >
              Apple or Outlook (.ics)
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

'use client';

import { AlertCircle, AlertTriangle, CheckCircle2, Hash, SortAsc } from 'lucide-react';
import { cn } from '@/lib/core/utils';
import { isValidUrl, normalizeUrl } from '@/lib/portal/utils/urlValidation';
import { RichDescriptionEditor } from '@/components/portal/ui/RichDescriptionEditor';
import type { EventFormState } from './useEventFormState';
import { RoundsField } from './RoundsField';

// Title, slug, description, display position, venue and rounds.
export function GeneralDetailsSection({ form }: { form: EventFormState }) {
  const {
    name,
    setName,
    nameError,
    isCheckingName,
    slug,
    setSlug,
    slugError,
    isCheckingSlug,
    description,
    setDescription,
    displayOrder,
    setDisplayOrder,
    orderError,
    isCheckingOrder,
    venue,
    setVenue,
    venueType,
    setVenueType,
    venueUrlError,
    setVenueUrlError,
  } = form;

  return (
    <div id="ef-about" className="scroll-mt-32 space-y-4 pt-4 border-t border-hairline">
      <h3 className="ed-subhead text-ink">
        About the event
      </h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-caption font-bold text-ink mb-1">
            Event name <span className="text-signal-danger">*</span>
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Hackathon"
            className={`ed-field ${nameError ? 'border-signal-danger/25 focus:border-signal-danger/25 focus:ring-signal-danger/20' : ''}`}
          />
          {isCheckingName ? (
            <p className="text-caption text-ink-faint mt-1 flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-2.5 rounded-full border-2 border-hairline border-t-transparent animate-spin" />
              Checking title availability...
            </p>
          ) : nameError ? (
            <p className="text-caption font-semibold text-signal-danger mt-1 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              {nameError}
            </p>
          ) : name.trim() ? (
            <p className="text-caption font-semibold text-signal-live mt-1 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              Event title is unique & available
            </p>
          ) : null}
        </div>

        <div>
          <label className="block text-caption font-bold text-ink mb-1">
            URL Slug <span className="text-signal-danger">*</span>
          </label>
          <div className="relative">
            <Hash className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-faint" />
            <input
              type="text"
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
              placeholder="hackathon"
              className={`ed-field pl-9 font-mono ${slugError ? 'border-signal-danger/25 focus:border-signal-danger/25 focus:ring-signal-danger/20' : ''}`}
            />
          </div>
          {isCheckingSlug ? (
            <p className="text-caption text-ink-faint mt-1 flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-2.5 rounded-full border-2 border-hairline border-t-transparent animate-spin" />
              Checking URL slug availability...
            </p>
          ) : slugError ? (
            <p className="text-caption font-semibold text-signal-danger mt-1 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              {slugError}
            </p>
          ) : slug.trim() ? (
            <p className="text-caption font-semibold text-signal-live mt-1 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              URL slug is unique & available
            </p>
          ) : null}
        </div>
      </div>

      <div>
        <label className="block text-caption font-bold text-ink mb-1">
          Description <span className="text-signal-danger">*</span>
        </label>
        <RichDescriptionEditor
          value={description}
          onChange={setDescription}
          placeholder="Describe event rules, details, eligibility, schedule..."
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-caption font-bold text-ink mb-1">
            Display Order Position <span className="text-signal-danger">*</span>
          </label>
          <div className="relative">
            <SortAsc className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-faint" />
            <input
              type="number"
              min={1}
              step={1}
              required
              value={displayOrder}
              onChange={(e) => {
                const val = e.target.value;
                if (val === '' || parseInt(val, 10) >= 1) {
                  setDisplayOrder(val);
                }
              }}
              placeholder="e.g. 1"
              className={`ed-field pl-9 font-mono ${orderError ? 'border-signal-danger/25 focus:border-signal-danger/25 focus:ring-signal-danger/20' : ''}`}
            />
          </div>
          {isCheckingOrder ? (
            <p className="text-caption text-ink-faint mt-1 flex items-center gap-1.5">
              <span className="inline-block w-2.5 h-2.5 rounded-full border-2 border-hairline border-t-transparent animate-spin" />
              Checking order position...
            </p>
          ) : orderError ? (
            <p className="text-caption font-semibold text-signal-danger mt-1 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              {orderError}
            </p>
          ) : displayOrder && parseInt(displayOrder, 10) >= 1 ? (
            <p className="text-caption font-semibold text-signal-live mt-1 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              Position #{displayOrder} is available (appears #{displayOrder} on event page)
            </p>
          ) : (
            <p className="text-micro text-ink-muted mt-1">
              Controls card sequence on the event page. Position 1 appears first, 2 appears
              second, etc.
            </p>
          )}
        </div>

        <div>
          <label htmlFor="ef-venue" className="block text-caption font-bold text-ink mb-1">
            Platform/Venue <span className="text-signal-danger">*</span>
          </label>
          <div className="space-y-1">
            <div className="relative flex items-center">
              <input
                id="ef-venue"
                // Text with the link keyboard: links are checked (and given
                // https://) on blur here and when saving, so a pasted
                // "lichess.org/..." is accepted instead of blocked.
                type="text"
                inputMode={venueType === 'LINK' ? 'url' : 'text'}
                autoCapitalize={venueType === 'LINK' ? 'off' : undefined}
                required
                value={venue}
                onFocus={() => setVenueUrlError(false)}
                onChange={(e) => {
                  setVenue(e.target.value);
                  if (venueUrlError) setVenueUrlError(false);
                }}
                onBlur={() => {
                  if (venueType === 'LINK') {
                    const trimmed = venue.trim();
                    if (trimmed) {
                      if (isValidUrl(trimmed)) {
                        setVenue(normalizeUrl(trimmed));
                        setVenueUrlError(false);
                      } else {
                        setVenueUrlError(true);
                      }
                    } else {
                      setVenueUrlError(false);
                    }
                  }
                }}
                placeholder={
                  venueType === 'LINK' ? 'e.g. https://meet.google.com/...' : 'e.g. SAC, Room 201'
                }
                className={cn(
                  'ed-field pr-24',
                  venueType === 'LINK' && venueUrlError && 'border-signal-danger focus:border-signal-danger'
                )}
              />
              <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center bg-surface-sunken p-0.5 rounded-lg border border-hairline">
                <button
                  type="button"
                  onClick={() => {
                    setVenueType('LINK');
                    setVenueUrlError(false);
                  }}
                  className={`px-2.5 py-0.5 text-micro font-bold uppercase tracking-wider rounded-md transition-all ${
                    venueType === 'LINK'
                      ? 'bg-surface-raised text-ink shadow-sm border border-hairline/80 dark:bg-white/15 dark:text-white dark:border-white/15'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  Link
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setVenueType('TEXT');
                    setVenueUrlError(false);
                  }}
                  className={`px-2.5 py-0.5 text-micro font-bold uppercase tracking-wider rounded-md transition-all ${
                    venueType === 'TEXT'
                      ? 'bg-surface-raised text-ink shadow-sm border border-hairline/80 dark:bg-white/15 dark:text-white dark:border-white/15'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  Text
                </button>
              </div>
            </div>
            {venueType === 'LINK' && venueUrlError && (
              <p className="text-micro text-signal-danger flex items-center gap-1 animate-in fade-in duration-150">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                Please enter a valid meeting or platform link (e.g. https://meet.google.com/...)
              </p>
            )}
          </div>
        </div>
      </div>
      <RoundsField value={form.rounds} onChange={form.setRounds} />
    </div>
  );
}

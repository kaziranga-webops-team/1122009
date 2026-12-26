'use client';

import { Calendar, Clock, MapPin, Users } from 'lucide-react';
import { EventStatus } from '@/types/portal';
import { Card } from '@/components/portal/ui/Card';
import type { EventFormState } from './useEventFormState';

// Dates, venue and capacity summary, plus the status and website switches
// the organiser sets before saving.
export function PreviewSidebar({ form }: { form: EventFormState }) {
  const {
    validatedPayload,
    setValidatedPayload,
    status,
    setStatus,
    showOnWebsite,
    setShowOnWebsite,
  } = form;

  return (
    <div className="space-y-4">
      <Card className="p-5 space-y-4">
        <h3 className="text-caption font-semibold text-ink-muted font-display">
          Event Summary
        </h3>

        <div className="space-y-3 text-caption text-ink-muted/80">
          <div className="flex items-start gap-2.5">
            <Calendar className="w-4 h-4 text-ink-faint shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-ink">Starts</div>
              <div>{new Date(validatedPayload.startDateTime).toLocaleString()}</div>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Clock className="w-4 h-4 text-ink-faint shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-ink">Ends</div>
              <div>{new Date(validatedPayload.endDateTime).toLocaleString()}</div>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Clock className="w-4 h-4 text-signal-danger shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-signal-danger">Registration closes</div>
              <div>
                {new Date(validatedPayload.registrationDeadline).toLocaleString()}
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <MapPin className="w-4 h-4 text-ink-faint shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-ink">Platform / Venue</div>
              <div>{validatedPayload.venue}</div>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Users className="w-4 h-4 text-ink-faint shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-ink">Who can register</div>
              <div>
                {validatedPayload.registrationType === 'TEAM'
                  ? `Team Event (${validatedPayload.minimumTeamSize || 2} – ${validatedPayload.maximumTeamSize || 4} members)`
                  : 'Individual Registration'}
                {validatedPayload.googleForm ? ', on your Google Form' : ''}
              </div>
            </div>
          </div>

          {validatedPayload.maximumParticipants && (
            <div className="flex items-start gap-2.5">
              <Users className="w-4 h-4 text-ink-faint shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-ink">Participant Capacity</div>
                <div>Max {validatedPayload.maximumParticipants} Participants</div>
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* Event Publication Status Card */}
      <Card className="p-5 space-y-3 bg-surface-raised border border-hairline">
        <div>
          <label className="block text-caption font-semibold text-ink mb-1">
            Event Status <span className="text-signal-danger">*</span>
          </label>
          <p className="text-micro text-ink-muted mb-2">
            Select the visibility status before saving.
          </p>
        </div>
        <select
          value={status}
          onChange={(e) => {
            const nextStatus = e.target.value as EventStatus;
            setStatus(nextStatus);
            if (validatedPayload) {
              setValidatedPayload({ ...validatedPayload, status: nextStatus });
            }
          }}
          className="ed-select text-caption font-medium"
        >
          <option value="" disabled>
            Select Event Status...
          </option>
          <option value="DRAFT">DRAFT (Admins only)</option>
          <option value="PUBLISHED">PUBLISHED (Open for users)</option>
          <option value="CLOSED">CLOSED (Registration locked)</option>
          <option value="COMPLETED">COMPLETED (Finished)</option>
        </select>

        <label className="flex items-start gap-3 rounded-xl border border-hairline bg-surface-sunken p-3 cursor-pointer">
          <input
            type="checkbox"
            checked={showOnWebsite}
            onChange={(e) => {
              setShowOnWebsite(e.target.checked);
              if (validatedPayload) setValidatedPayload({ ...validatedPayload, showOnWebsite: e.target.checked });
            }}
            className="mt-0.5 h-4 w-4 accent-[rgb(var(--brand))]"
          />
          <span>
            <span className="block text-caption font-semibold text-ink">Show on the public website</span>
            <span className="block text-micro text-ink-muted">
              Turn off for internal events. They stay in the portal for members, but the website does not list them.
            </span>
          </span>
        </label>
      </Card>
    </div>
  );
}

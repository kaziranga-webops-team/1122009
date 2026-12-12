'use client';

import { AlertCircle } from 'lucide-react';
import { RegistrationType } from '@/types/portal';
import type { EventFormState } from './useEventFormState';

// Dates, registration type, team size and capacity.
export function ScheduleSection({ form }: { form: EventFormState }) {
  const {
    registrationDeadline,
    setRegistrationDeadline,
    startDateTime,
    setStartDateTime,
    endDateTime,
    setEndDateTime,
    registrationType,
    setRegistrationType,
    minimumTeamSize,
    setMinimumTeamSize,
    maximumTeamSize,
    setMaximumTeamSize,
    teamSizeError,
    maximumParticipants,
    setMaximumParticipants,
  } = form;

  return (
    <div className="space-y-4 pt-4 border-t border-hairline">
      <h3 className="ed-subhead text-ink">
        Schedule & Limits
      </h3>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-caption font-bold text-ink mb-1">
            Registration Deadline <span className="text-signal-danger">*</span>
          </label>
          <input
            type="datetime-local"
            required
            value={registrationDeadline}
            onChange={(e) => setRegistrationDeadline(e.target.value)}
            className="ed-field text-caption"
          />
        </div>

        <div>
          <label className="block text-caption font-bold text-ink mb-1">
            Start Date & Time <span className="text-signal-danger">*</span>
          </label>
          <input
            type="datetime-local"
            required
            value={startDateTime}
            onChange={(e) => setStartDateTime(e.target.value)}
            className="ed-field text-caption"
          />
        </div>

        <div>
          <label className="block text-caption font-bold text-ink mb-1">
            End Date & Time <span className="text-signal-danger">*</span>
          </label>
          <input
            type="datetime-local"
            required
            value={endDateTime}
            onChange={(e) => setEndDateTime(e.target.value)}
            className="ed-field text-caption"
          />
        </div>
      </div>

      {registrationType === 'TEAM' ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-caption font-bold text-ink mb-1">
              Registration Type <span className="text-signal-danger">*</span>
            </label>
            <select
              value={registrationType}
              onChange={(e) => setRegistrationType(e.target.value as RegistrationType)}
              className="ed-select"
            >
              <option value="INDIVIDUAL">Individual Participation</option>
              <option value="TEAM">Team Participation</option>
            </select>
          </div>

          <div>
            <label className="block text-caption font-bold text-ink mb-1">
              Team Size (Min – Max) <span className="text-signal-danger">*</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min="1"
                required
                value={minimumTeamSize}
                onChange={(e) => setMinimumTeamSize(e.target.value)}
                placeholder="Min (e.g. 2)"
                className={`ed-field ${teamSizeError ? 'border-signal-danger/25 ring-1 ring-signal-danger/20' : ''}`}
              />
              <input
                type="number"
                min="1"
                required
                value={maximumTeamSize}
                onChange={(e) => setMaximumTeamSize(e.target.value)}
                placeholder="Max (e.g. 4)"
                className={`ed-field ${teamSizeError ? 'border-signal-danger/25 ring-1 ring-signal-danger/20' : ''}`}
              />
            </div>
            {teamSizeError && (
              <p className="text-micro font-semibold text-signal-danger mt-1 flex items-center gap-1 animate-in fade-in duration-150">
                <AlertCircle className="w-3 h-3 shrink-0" />
                <span>{teamSizeError}</span>
              </p>
            )}
          </div>

          <div>
            <label className="block text-caption font-bold text-ink mb-1">
              Max Teams (Optional)
            </label>
            <input
              type="number"
              min="1"
              value={maximumParticipants}
              onChange={(e) => setMaximumParticipants(e.target.value)}
              placeholder="Leave blank for unlimited"
              className="ed-field"
            />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-caption font-bold text-ink mb-1">
              Registration Type <span className="text-signal-danger">*</span>
            </label>
            <select
              value={registrationType}
              onChange={(e) => setRegistrationType(e.target.value as RegistrationType)}
              className="ed-select"
            >
              <option value="INDIVIDUAL">Individual Participation</option>
              <option value="TEAM">Team Participation</option>
            </select>
          </div>

          <div>
            <label className="block text-caption font-bold text-ink mb-1">
              Max Participants (Optional)
            </label>
            <input
              type="number"
              min="1"
              value={maximumParticipants}
              onChange={(e) => setMaximumParticipants(e.target.value)}
              placeholder="Leave blank for unlimited"
              className="ed-field"
            />
          </div>
        </div>
      )}
    </div>
  );
}

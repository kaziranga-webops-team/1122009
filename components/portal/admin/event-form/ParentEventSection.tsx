'use client';

import { Layers } from 'lucide-react';
import type { EventFormState } from './useEventFormState';
import { NO_FESTIVAL_ID, isFestival } from '@/lib/portal/festivals';
import { OrganisersField } from './OrganisersField';

// The festival it is part of (optional: None for a single event, or a new
// festival), the organising community and categories.
export function ParentEventSection({ form }: { form: EventFormState }) {
  const {
    canCreateParentEvent,
    showNewMegaEventInput,
    setShowNewMegaEventInput,
    mainEventId,
    setMainEventId,
    eventGroups,
    newMegaEventName,
    setNewMegaEventName,
    newMegaEventDescription,
    setNewMegaEventDescription,
    newMegaEventCoverImage,
    setNewMegaEventCoverImage,
    isHead,
    communitySlug,
    setCommunitySlug,
    organisers,
    setOrganisers,
    communityOptions,
    category,
    setCategory,
  } = form;

  return (
    <div id="ef-festival" className="scroll-mt-32 space-y-4">
      <h3 className="ed-subhead text-ink flex items-center gap-2">
        <Layers className="w-4 h-4 text-brand" />
        <span>Festival</span>
      </h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="ev-festival" className="block text-caption font-bold text-ink">
              Festival
            </label>
            {!canCreateParentEvent ? null : !showNewMegaEventInput ? (
              <button
                type="button"
                onClick={() => setShowNewMegaEventInput(true)}
                className="text-micro font-bold text-accent hover:underline"
              >
                + New festival
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowNewMegaEventInput(false)}
                className="text-micro font-bold text-signal-danger hover:underline"
              >
                Cancel
              </button>
            )}
          </div>

          {!showNewMegaEventInput ? (
            <>
              <select
                id="ev-festival"
                value={mainEventId || NO_FESTIVAL_ID}
                onChange={(e) => setMainEventId(e.target.value)}
                className="ed-select"
              >
                <option value={NO_FESTIVAL_ID}>None, a single event</option>
                {eventGroups
                  .filter((group) => isFestival(group.id))
                  .map((group) => (
                    <option key={group.id} value={group.id}>
                      {group.name}
                    </option>
                  ))}
              </select>
              <p className="mt-1 text-caption text-ink-muted">
                Pick one only when this event is part of a bigger festival. Members then see the festival&rsquo;s name on it and can see its events together.
              </p>
            </>
          ) : (
            <div className="space-y-4 pt-1">
              <div>
                <label className="block text-caption font-bold text-ink mb-1">
                  Festival name <span className="text-signal-danger">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newMegaEventName}
                  onChange={(e) => setNewMegaEventName(e.target.value)}
                  placeholder="e.g. Kaziranga Fest 2026, Tech Week, Sports Meet"
                  className="ed-field"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-caption font-bold text-ink">Description</label>
                  <span
                    className={`text-caption font-mono font-bold ${newMegaEventDescription.length >= 215 ? 'text-signal-danger' : 'text-ink-faint'}`}
                  >
                    {newMegaEventDescription.length}/215
                  </span>
                </div>
                <textarea
                  rows={2}
                  maxLength={215}
                  value={newMegaEventDescription}
                  onChange={(e) => setNewMegaEventDescription(e.target.value)}
                  placeholder="e.g. Annual inter-hostel cultural and technical championship (max 215 chars)..."
                  className="ed-field"
                />
              </div>
              <div>
                <label className="block text-caption font-bold text-ink mb-1">
                  Poster image
                </label>
                <input
                  type="text" inputMode="url" autoCapitalize="off" spellCheck={false}
                  value={newMegaEventCoverImage}
                  onChange={(e) => setNewMegaEventCoverImage(e.target.value)}
                  placeholder="https://images.unsplash.com/... or Google Drive link"
                  className="ed-field"
                />
              </div>
            </div>
          )}

          <div className="mt-4">
            <label htmlFor="ev-community" className="block text-caption font-bold text-ink mb-1">
              Organised by {isHead && <span className="text-signal-danger">*</span>}
            </label>
            <select
              id="ev-community"
              value={communitySlug}
              onChange={(e) => setCommunitySlug(e.target.value)}
              required={isHead}
              disabled={isHead && communityOptions.length <= 1}
              className="ed-select"
            >
              {!isHead && <option value="">The house (no community)</option>}
              {communityOptions.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-4">
            <OrganisersField value={organisers} onChange={setOrganisers} />
          </div>
        </div>

        <div>
          <label className="block text-caption font-bold text-ink mb-2">
            Categories <span className="text-signal-danger">*</span>
          </label>
          <div className="flex flex-wrap gap-3">
            {['Technical', 'Cultural', 'Sports', 'Other'].map((cat) => (
              <label key={cat} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={category.includes(cat)}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setCategory([...category, cat]);
                    } else {
                      setCategory(category.filter((c) => c !== cat));
                    }
                  }}
                  className="text-ink-muted focus:ring-accent/30 rounded"
                />
                <span className="text-caption text-ink">{cat}</span>
              </label>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

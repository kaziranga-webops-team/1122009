'use client';

import { GripVertical, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/portal/ui/Button';
import { UrlInput } from '@/components/portal/ui/UrlInput';
import type { GuestsState } from './useGuestsState';

// On/off switch for guests or judges, and the list of their details.
export function GuestsSection({ guestsState }: { guestsState: GuestsState }) {
  const {
    hasGuests,
    handleToggleHasGuests,
    guests,
    handleAddGuest,
    draggedGuestId,
    setDraggedGuestId,
    dragOverGuestId,
    setDragOverGuestId,
    handleReorderGuest,
    handleRemoveGuest,
    updateGuest,
  } = guestsState;

  return (
    <div id="ef-guests" className="scroll-mt-32 space-y-4 pt-4 border-t border-hairline">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="ed-subhead text-ink flex items-center gap-2">
            <span>Guests and judges</span>
          </h3>
          <p className="text-micro text-ink-muted mt-0.5">People who will judge or speak, shown on the event page.</p>
        </div>
        <label className="relative inline-flex items-center cursor-pointer">
          <input
            type="checkbox"
            checked={hasGuests}
            onChange={(e) => handleToggleHasGuests(e.target.checked)}
            className="sr-only peer"
          />
          <div className="w-11 h-6 bg-surface-sunken peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-hairline after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand"></div>
        </label>
      </div>

      {hasGuests && (
        <div className="space-y-4 pt-1">
          <div className="flex items-center justify-between">
            <span className="text-caption font-semibold text-ink-muted">
              Guests List ({guests.length})
            </span>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              leftIcon={<Plus className="w-3.5 h-3.5" />}
              onClick={handleAddGuest}
            >
              Add Guest
            </Button>
          </div>

          <div className="space-y-3">
            {guests.map((guest) => (
              <div
                key={guest.id}
                draggable={guests.length > 1}
                onDragStart={(e) => {
                  e.dataTransfer.setData('text/plain', guest.id);
                  setDraggedGuestId(guest.id);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragOverGuestId !== guest.id) setDragOverGuestId(guest.id);
                }}
                onDragLeave={() => {
                  if (dragOverGuestId === guest.id) setDragOverGuestId(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const sourceId = e.dataTransfer.getData('text/plain') || draggedGuestId;
                  if (sourceId) handleReorderGuest(sourceId, guest.id);
                  setDraggedGuestId(null);
                  setDragOverGuestId(null);
                }}
                onDragEnd={() => {
                  setDraggedGuestId(null);
                  setDragOverGuestId(null);
                }}
                className={`p-4 bg-surface-sunken rounded-xl border relative group transition-all duration-150 flex items-center gap-2.5 ${
                  dragOverGuestId === guest.id && draggedGuestId !== guest.id
                    ? 'border-hairline ring-2 ring-accent/20 bg-surface-sunken scale-[1.01]'
                    : 'border-hairline'
                } ${draggedGuestId === guest.id ? 'opacity-40 border-dashed' : ''}`}
              >
                {guests.length > 1 && (
                  <div
                    className="cursor-grab active:cursor-grabbing text-ink-faint hover:text-ink-faint p-1 -ml-1 select-none transition-colors shrink-0"
                    title="Drag to reposition"
                  >
                    <GripVertical className="w-4 h-4" />
                  </div>
                )}

                <div className="flex-1 space-y-3">
                  {guests.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveGuest(guest.id)}
                      className="absolute top-3 right-3 p-1.5 text-signal-danger hover:bg-signal-danger/10 hover:text-signal-danger rounded-lg transition-colors"
                      title="Delete guest"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}

                  <div
                    className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 ${guests.length > 1 ? 'pr-8' : ''}`}
                  >
                    <div>
                      <label className="block text-micro font-bold text-ink-muted mb-1">
                        Name <span className="text-signal-danger">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={guest.name}
                        onChange={(e) => updateGuest(guest.id, 'name', e.target.value)}
                        placeholder="e.g. Dr. Jane Doe"
                        className="ed-field text-caption py-1.5"
                      />
                    </div>
                    <div>
                      <label className="block text-micro font-bold text-ink-muted mb-1">
                        Designation <span className="text-signal-danger">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={guest.designation || ''}
                        onChange={(e) => updateGuest(guest.id, 'designation', e.target.value)}
                        placeholder="e.g. VP @ Tech / Keynote Speaker"
                        className="ed-field text-caption py-1.5"
                      />
                    </div>
                    <div>
                      <label className="block text-micro font-bold text-ink-muted mb-1">
                        Social Link
                      </label>
                      <UrlInput
                        value={guest.socialLinks || ''}
                        onChange={(val) => updateGuest(guest.id, 'socialLinks', val)}
                        placeholder="e.g. https://linkedin.com/in/..."
                        errorMessage="Invalid web link"
                        className="text-caption py-1.5"
                      />
                    </div>
                    <div>
                      <label className="block text-micro font-bold text-ink-muted mb-1">
                        Photo Link
                      </label>
                      <UrlInput
                        value={guest.photoUrl || ''}
                        onChange={(val) => updateGuest(guest.id, 'photoUrl', val)}
                        placeholder="https://images.unsplash.com/..."
                        errorMessage="Invalid web link"
                        className="text-caption py-1.5"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-micro font-bold text-ink-muted">
                        About <span className="text-signal-danger">*</span>
                      </label>
                      <span
                        className={`text-micro font-mono font-bold ${(guest.about || '').length >= 250 ? 'text-signal-danger' : 'text-ink-faint'}`}
                      >
                        {(guest.about || '').length}/250
                      </span>
                    </div>
                    <textarea
                      rows={2}
                      required
                      maxLength={250}
                      value={guest.about || ''}
                      onChange={(e) => updateGuest(guest.id, 'about', e.target.value)}
                      placeholder="e.g. AI researcher and technology leader with 15+ years experience in distributed systems."
                      className="ed-field text-caption"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

'use client';

import { Badge } from '@/components/portal/ui/Badge';
import { Button } from '@/components/portal/ui/Button';
import { Modal } from '@/components/portal/ui/Modal';
import type { ArchivedUserEntry } from './types';

/** A past member's preserved event registrations. */
export function RegistrationHistoryModal({ entry, onClose }: { entry: ArchivedUserEntry | null; onClose: () => void }) {
  return (
    <Modal
      isOpen={!!entry}
      onClose={onClose}
      title="Preserved Event Registrations"
      subtitle={`${entry?.user.name} (${entry?.user.email})`}
      maxWidth="lg"
    >
      <div className="space-y-4 text-caption sm:text-sm">
        <p className="text-caption text-ink-muted">
          Historical tournament & event registration records for this student.
        </p>

        <div className="max-h-72 overflow-y-auto space-y-2.5">
          {entry?.registrations.map((reg, idx) => (
            <div
              key={idx}
              className="p-3 rounded-xl bg-surface-sunken border border-hairline space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-caption text-ink">
                  {reg.eventTitle || `Event #${reg.eventId}`}
                </span>
                <Badge
                  tone={
                    reg.status === 'CONFIRMED'
                      ? 'live'
                      : reg.status === 'CANCELLED'
                      ? 'danger'
                      : 'neutral'
                  }
                  size="sm"
                >
                  {reg.status}
                </Badge>
              </div>
              <div className="grid grid-cols-2 gap-2 text-caption text-ink-muted">
                <div>
                  <span className="text-ink-faint">Programme: </span>
                  {reg.programmeSnapshot || 'N/A'}
                </div>
                <div>
                  <span className="text-ink-faint">Region: </span>
                  {reg.regionSnapshot || 'N/A'}
                </div>
                <div>
                  <span className="text-ink-faint">Registered on: </span>
                  {new Date(reg.createdAt).toLocaleDateString()}
                </div>
                <div>
                  <span className="text-ink-faint">Type: </span>
                  {reg.registrationType}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-end pt-3 border-t border-hairline">
          <Button type="button" variant="ghost" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </Modal>
  );
}

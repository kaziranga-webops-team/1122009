import type { EventItem } from '@/types/portal';
import { ConfirmModal } from '@/components/portal/ui/ConfirmModal';
import { Button } from '@/components/portal/ui/Button';

interface DeleteEventWindowProps {
  /** The event being deleted; none keeps the window closed. */
  event?: EventItem;
  busy: boolean;
  onClose: () => void;
  onDelete: () => void;
  onHide: () => void;
}

/** Asks before an event is deleted: what is lost with it, and hiding it as the way to keep it. */
export function DeleteEventWindow({ event, busy, onClose, onDelete, onHide }: DeleteEventWindowProps) {
  const people = Number(event?.currentRegistrationCount) || 0;
  const name = event?.name || 'this event';
  const signUps = people === 1 ? '1 registration' : `${people} registrations`;

  return (
    <ConfirmModal
      isOpen={!!event}
      onClose={onClose}
      onConfirm={onDelete}
      title="Delete this event?"
      message={
        people > 0
          ? `${name} has ${signUps}. Deleting it also removes every registration, with their answers, submissions, team invites and leaderboard points. You will lose all of it, and it can't be undone.`
          : `${name} is removed permanently, with anything saved under it. This can't be undone.`
      }
      confirmText={people > 0 ? 'Delete everything' : 'Delete event'}
      cancelText="Keep it"
      variant="danger"
      isLoading={busy}
    >
      {event && event.status !== 'DRAFT' && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-hairline-strong p-3.5">
          <p className="min-w-0 flex-1 basis-48 text-[0.875rem] leading-snug text-ink-muted">Need it later? Hide it: it leaves the website and members can&apos;t see it, and nothing is lost.</p>
          <Button variant="outline" size="md" onClick={onHide} disabled={busy}>
            Hide instead
          </Button>
        </div>
      )}
    </ConfirmModal>
  );
}

import type { EventItem, Registration } from '@/types/portal';
import type { useRegistrationForm } from './useRegistrationForm';

/** A registration that has just been made (not an edit): enough to print its ticket. */
export interface RegistrationResult {
  registrationId: string;
  region: string;
  teamName?: string;
  teammates: string[];
  /** One line per teammate who could not be invited, with why. */
  inviteProblems?: string[];
}

export interface RegistrationModalProps {
  event: EventItem | null;
  existingRegistration?: Registration | null;
  isOpen: boolean;
  onClose: () => void;
  /** Called after a save. A new registration comes with what its ticket needs. */
  onSuccess?: (result?: RegistrationResult) => void;
  // Team join mode props
  joinTeamId?: string;
  joinInvitationId?: string;
}

/** Everything the form holds: its fields, team state and what is derived from them. */
export type RegistrationFormState = ReturnType<typeof useRegistrationForm>;

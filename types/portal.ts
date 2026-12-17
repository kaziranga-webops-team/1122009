/**
 * RC = Regional Coordinator: runs events and maintains their own council
 * profile. COMMUNITY_HEAD runs one or more of the house's communities.
 * See lib/portal/permissions.ts and lib/portal/roles.ts.
 */
export type UserRole = 'USER' | 'COMMUNITY_HEAD' | 'RC' | 'ADMIN' | 'SUPER_ADMIN';

export interface UserProfile {
  uid: string;
  email: string;
  name: string; // Normalized name
  phone: string;
  region: string;
  level: string;
  /** When the member last confirmed their level. Asked again each term (about four months). */
  levelConfirmedAt?: string;
  programme: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string;
  avatarUrl?: string;
  /** Links an RC to the public council_members row they may edit. */
  councilMemberId?: string | null;
  /** Communities (slugs from lib/communities.ts) a COMMUNITY_HEAD runs. */
  communitySlugs?: string[];
  /** Academic term from the house allocation sheet (e.g. "26DS"). Unchangeable by the member. */
  term?: string;
  /** Allocated house from the sheet (e.g. "Kaziranga House"). Unchangeable by the member. */
  house?: string;
  /** Raw Allocated_Region from the sheet (e.g. "Chandigarh Region"). Unchangeable by the member. */
  allocatedRegion?: string;
  /** For an RC: the region they coordinate. Set by a super admin with the role. */
  rcRegion?: string;
  isAccessRevoked?: boolean;
  revokedAt?: string;
  revokedBy?: string;
}

export type EventStatus = 'DRAFT' | 'PUBLISHED' | 'CLOSED' | 'COMPLETED';
export type RegistrationType = 'INDIVIDUAL' | 'TEAM';

export interface EventGroup {
  id: string;
  name: string;
  slug?: string;
  description: string;
  coverImageUrl: string | null;
  status: EventStatus;
  createdBy: string; // userId
  createdAt: string;
  updatedAt: string;
}

export interface Tenure {
  id: string;
  name: string;
  displayName: string;
  active: boolean;
  createdAt: any;
  updatedAt: any;
}

export interface MainEvent {
  id: string;
  tenureId: string;
  name: string;
  title?: string;
  description: string;
  status: EventStatus;
  createdAt: any;
  updatedAt: any;
  migratedAt?: any;
}

/** One credit for an event: a region, a community or a person. */
export type OrganiserKind = 'REGION' | 'COMMUNITY' | 'PERSON';
export interface EventOrganiser {
  kind: OrganiserKind;
  name: string;
}

/** One round of an event: its name, when it happens (optional, free text) and what happens in it. */
export interface EventRound {
  id: string;
  name: string;
  when?: string;
  detail?: string;
}

export interface EventCustomQuestion {
  id: string;
  question: string;
  type: 'text' | 'textarea' | 'radio' | 'checkbox';
  required: boolean;
  options?: string[]; // Used for radio and checkbox
}

export type SubmissionTiming = 'DURING_REGISTRATION' | 'AFTER_REGISTRATION';
export type SubmissionType = 'LINK' | 'TEXT';

export interface SubmissionRequirement {
  id: string;
  label: string;
  type: SubmissionType;
  timing?: SubmissionTiming;
  deadline?: string | null;
  required?: boolean;
}

export interface EventGuest {
  id: string;
  name: string;
  designation?: string;
  about?: string;
  socialLinks?: string;
  photoUrl?: string;
}

export interface EventItem {
  id: string;
  tenureId?: string; // Academic tenure association
  mainEventId?: string; // Parent mega event grouping (optional)
  name: string;
  slug?: string;
  description: string;
  category: string | string[];
  displayOrder?: number;
  startDateTime: string;
  endDateTime: string;
  registrationEndDateTime?: string | null;
  registrationDeadline: string;
  venue: string;
  venueType?: 'LINK' | 'TEXT';
  registrationType: RegistrationType;
  maximumParticipants: number | null;
  minimumTeamSize?: number | null;
  maximumTeamSize: number | null;
  rulebookUrl: string | null;
  coverImageUrl: string | null;
  /** The community running this event, if any; its heads may manage it. */
  communitySlug?: string | null;
  /** Who else is credited for it: regions, communities and people (saved in `extra`). */
  organisers?: EventOrganiser[];
  /** How it runs, in order (saved in `extra`). */
  rounds?: EventRound[];
  status: EventStatus;
  hasBeenPublished?: boolean;
  createdBy: string; // userId
  createdAt: string;
  updatedAt: string;
  migratedAt?: any;
  currentRegistrationCount?: number;
  customQuestions?: EventCustomQuestion[];
  requireSubmission?: boolean;
  /** False for internal events: listed in the portal only, never on the public site. */
  showOnWebsite?: boolean;
  submissionTiming?: SubmissionTiming | SubmissionTiming[];
  submissionType?: SubmissionType; // Keep for backward compatibility, use submissionRequirements instead
  submissionInstructions?: string;
  duringSubmissionInstructions?: string | null;
  afterSubmissionInstructions?: string | null;
  submissionDeadline?: string | null;
  submissionRequirements?: SubmissionRequirement[];
  hasGuests?: boolean;
  guests?: EventGuest[];
  winner?: string;
  runnerUp1?: string;
  runnerUp2?: string;
  honourableMentions?: string;
  /** When results were first published; set once. */
  resultsPublishedAt?: string;
}

export type RegistrationStatus = 'CONFIRMED' | 'WAITLISTED' | 'CANCELLED';

export interface Registration {
  id: string;
  tenureId?: string;
  mainEventId?: string;
  eventId: string;
  subEventId?: string | null;
  eventTitle?: string;
  /** Copied from the event, so the community's heads can see who registered. */
  communitySlug?: string | null;
  userId: string;
  nameSnapshot: string;
  emailSnapshot: string;
  phoneSnapshot: string;
  regionSnapshot: string;
  levelSnapshot: string;
  programmeSnapshot: string;
  registrationType: RegistrationType;
  status: RegistrationStatus;
  createdAt: string;
  updatedAt: string;
  migratedAt?: any;
  customAnswers?: Record<string, any>;
  submissionContent?: string | null;
  submissionAnswers?: Record<string, string>;
  submittedAt?: string | null;
  // Team fields
  teamId?: string;          // Shared team anchor ID (= initiator's registration ID)
  teamName?: string;        // Name of the team (only present if team registration with teammates)
  teamRole?: 'INITIATOR' | 'MEMBER';
  teamInvitationId?: string; // For members: the invitation that led to this registration
}

export type TeamInvitationStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED';

export interface TeamInvitation {
  id: string;
  teamRegistrationId: string; // The initiator's registration ID (acts as team anchor)
  eventId: string;
  mainEventId: string;
  tenureId: string;
  inviterUserId: string;
  inviterName: string;
  inviterEmail: string;
  inviteeEmail: string;
  inviteeUserId?: string;
  status: TeamInvitationStatus;
  eventName: string;
  createdAt: string;
  updatedAt: string;
}

export interface Submission {
  id: string;
  userId: string;
  tenureId?: string;
  mainEventId?: string;
  eventId: string;
  subEventId?: string | null;
  content: string; // e.g. URL or text
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: any;
  updatedAt: any;
  migratedAt?: any;
}

export interface Winner {
  id: string;
  userId: string;
  tenureId?: string;
  mainEventId?: string;
  eventId: string;
  subEventId?: string | null;
  position: number;
  category?: string;
  submissionId?: string;
  createdAt: any;
  updatedAt: any;
}

export interface NotificationItem {
  id: string;
  userId: string; // Target user or 'GLOBAL'
  title: string;
  message: string;
  type: 'INFO' | 'SUCCESS' | 'WARNING' | 'EVENT' | 'ROLE_CHANGE' | 'TEAM_INVITE';
  linkUrl?: string;
  read: boolean;
  createdAt: string;
  isGlobal?: boolean;
  // Team invitation metadata (for inline accept/reject in notifications)
  teamInvitationId?: string;
}

export interface AuditLog {
  id: string;
  actorUserId: string;
  actorEmail: string;
  action: string;
  target: string;
  timestamp: string;
  metadata?: Record<string, any>;
}

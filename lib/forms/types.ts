// ─────────────────────────────────────────────────────────────────────────────
// The house's own forms: the shape of a form, its questions and its answers.
//
// Forms replace Google Forms for registrations, RSVPs and feedback. A form is
// one Firestore document (`forms/{id}`); each submission is a document in
// `forms/{id}/responses`. Every read and write goes through /api/forms, so
// the browser never touches these collections directly.
// ─────────────────────────────────────────────────────────────────────────────

import type { FormColour } from './colours';

/** The kinds of question a form can ask, in the order the builder offers them. */
export type FieldType =
  | 'short' // one line of text
  | 'long' // a paragraph
  | 'email'
  | 'phone'
  | 'number'
  | 'choice' // pick one
  | 'multi' // pick any
  | 'dropdown' // pick one from a long list
  | 'yesno'
  | 'rating' // 1–5 stars
  | 'scale' // 0–10 (or a custom range)
  | 'date'
  | 'link' // a URL: a drive folder, a GitHub repo, a video
  | 'consent' // one tick box: "I agree to…"
  | 'section' // no answer: starts a new part ("Personal details", "Consent")
  | 'statement'; // no answer: a note between questions

/** Answers a signed-in member never has to type: filled from their profile. */
export type PrefillKey = 'name' | 'email' | 'phone' | 'region' | 'roll';

export interface FormField {
  id: string;
  type: FieldType;
  label: string;
  /** One line under the question. */
  help?: string;
  required?: boolean;
  placeholder?: string;
  /** For choice, multi and dropdown. */
  options?: string[];
  /** Adds an "Other" option with its own text box (choice and multi). */
  allowOther?: boolean;
  /** number: smallest and largest allowed; scale: the ends of the range. */
  min?: number;
  max?: number;
  /** scale: words under the two ends ("Not at all", "Very"). */
  minLabel?: string;
  maxLabel?: string;
  /** short and long text: most characters. */
  maxLength?: number;
  /** multi: most options that can be picked. */
  maxPicks?: number;
  prefill?: PrefillKey;
  /** Only ask this when an earlier answer matches. */
  showIf?: { fieldId: string; equals: string } | null;
}

export type FormStatus = 'DRAFT' | 'OPEN' | 'CLOSED';

export interface FormSettings {
  /** One question at a time (best for short forms) or all on one page. */
  layout: 'steps' | 'page';
  /** The colour it is filled in on; forms made before there was a choice are cream. */
  colour?: FormColour;
  /** Members must sign in to the portal first; answers can then be prefilled. */
  requireSignIn: boolean;
  /** One response per signed-in member. Needs requireSignIn. */
  oneResponsePerPerson: boolean;
  /** Stops taking responses after this moment. */
  closesAt: string | null;
  /** Stops taking responses after this many. */
  responseLimit: number | null;
  thankYouTitle: string;
  thankYouMessage: string;
  /** A button on the thank-you screen (e.g. the WhatsApp group). */
  thankYouLink: { label: string; url: string } | null;
  /** Ties the form to a portal event, so it shows on that event's page. */
  eventId: string | null;
  /** Opening the form goes to this Google Form instead of our questions (lib/forms/google.ts). */
  googleForm?: string | null;
}

export interface FormDoc {
  id: string;
  title: string;
  description: string;
  status: FormStatus;
  fields: FormField[];
  settings: FormSettings;
  ownerUid: string;
  ownerName: string;
  /** A community head's form belongs to one of their communities. */
  communitySlug: string | null;
  responseCount: number;
  createdAt: string;
  updatedAt: string;
}

export type AnswerValue = string | string[] | number | boolean | null;
export type Answers = Record<string, AnswerValue>;

export interface FormResponse {
  id: string;
  formId: string;
  answers: Answers;
  userId: string | null;
  /** Who sent it, when known (signed in, or from the name/email questions). */
  name: string;
  email: string;
  createdAt: string;
}

/** What the fill page needs to know before showing the form. */
export type FormAvailability = 'open' | 'draft' | 'closed' | 'full' | 'past-deadline';

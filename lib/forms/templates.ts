// Ready-made starting points, so most forms take a minute to make: the
// house's common jobs, with the questions it always asks. Name, email and
// phone fill themselves in for signed-in members.
import type { FormField } from './types';
import { newId } from './logic';

export interface FormTemplate {
  id: string;
  title: string;
  description: string;
  /** One line in the template picker. */
  blurb: string;
  fields: () => FormField[];
}

const f = (x: Omit<FormField, 'id'>): FormField => ({ id: newId(), ...x });

const who = (): FormField[] => [
  f({ type: 'short', label: 'Your name', required: true, prefill: 'name' }),
  f({ type: 'email', label: 'Your email', required: true, prefill: 'email' }),
  f({ type: 'phone', label: 'WhatsApp number', help: 'For updates about this event only.', required: true, prefill: 'phone' }),
];

export const FORM_TEMPLATES: FormTemplate[] = [
  {
    id: 'blank',
    title: 'Untitled form',
    description: '',
    blurb: 'Start from nothing',
    fields: () => [],
  },
  {
    id: 'registration',
    title: 'Event registration',
    description: 'Register for the event. It takes a minute.',
    blurb: 'Who is coming, how to reach them, any team',
    fields: () => [
      f({ type: 'section', label: 'About you', help: 'Filled in from your profile. Check it is right.' }),
      ...who(),
      f({ type: 'short', label: 'Your region', required: true, prefill: 'region' }),
      f({ type: 'section', label: 'Your team' }),
      f({ type: 'choice', label: 'Are you joining alone or with a team?', required: true, options: ['Alone', 'With a team'] }),
      f({ type: 'short', label: 'Team name', required: true, showIf: null }),
      f({ type: 'long', label: 'Anything we should know?', help: 'Access needs, questions, ideas.' }),
      f({ type: 'section', label: 'Consent' }),
      f({ type: 'consent', label: 'I agree that the organisers may use these details to run this event and contact me about it.', required: true }),
    ],
  },
  {
    id: 'member',
    title: 'Member details',
    description: 'Tell us a little about yourself so the house can plan things you will enjoy.',
    blurb: 'Personal details, interests, consent',
    fields: () => [
      f({ type: 'section', label: 'Personal details' }),
      ...who(),
      f({ type: 'short', label: 'Roll number', required: true, prefill: 'roll' }),
      f({ type: 'short', label: 'Your region', required: true, prefill: 'region' }),
      f({ type: 'section', label: 'Personal interests', help: 'Pick what you would join. There are no wrong answers.' }),
      f({ type: 'multi', label: 'What are you into?', required: true, options: ['Coding and tech', 'Music and dance', 'Art and craft', 'Photography', 'Gaming and esports', 'Chess', 'Sports and fitness', 'Quizzing'], allowOther: true }),
      f({ type: 'choice', label: 'How do you like to join in?', options: ['Online', 'In person, in my region', 'Both'] }),
      f({ type: 'long', label: 'What should the house do more of?' }),
      f({ type: 'section', label: 'Consent' }),
      f({ type: 'consent', label: 'I agree that Kaziranga House may keep these details to plan events and contact me about them.', required: true }),
      f({ type: 'consent', label: 'Photos of me at house events may be shared on the house\u2019s pages.', required: false }),
    ],
  },
  {
    id: 'rsvp',
    title: 'Meetup RSVP',
    description: 'Tell us if you can make it, so we book the right space.',
    blurb: 'Coming or not, plus-ones, food',
    fields: () => [
      ...who().slice(0, 2),
      f({ type: 'choice', label: 'Can you make it?', required: true, options: ['Yes, I will be there', 'Maybe', 'Not this time'] }),
      f({ type: 'number', label: 'How many people are you bringing?', min: 0, max: 5, help: 'Zero if it is just you.' }),
      f({ type: 'choice', label: 'Food preference', options: ['Vegetarian', 'Non-vegetarian', 'Vegan', 'Jain'] }),
    ],
  },
  {
    id: 'feedback',
    title: 'Event feedback',
    description: 'Two minutes, and the next one gets better.',
    blurb: 'Stars, what worked, what to change',
    fields: () => [
      f({ type: 'rating', label: 'How was it overall?', required: true }),
      f({ type: 'scale', label: 'How likely are you to come to the next one?', required: true, min: 0, max: 10, minLabel: 'Not likely', maxLabel: 'Very likely' }),
      f({ type: 'long', label: 'What did you enjoy most?' }),
      f({ type: 'long', label: 'What should we change?' }),
    ],
  },
  {
    id: 'submission',
    title: 'Competition entry',
    description: 'Send your entry before the deadline.',
    blurb: 'Who you are, a link to your work, a short note',
    fields: () => [
      ...who().slice(0, 2),
      f({ type: 'link', label: 'Link to your entry', help: 'A drive folder, GitHub repo or video. Make sure it opens for anyone with the link.', required: true }),
      f({ type: 'long', label: 'Tell us about it', maxLength: 600 }),
    ],
  },
];

/** The registration template's team name only shows for teams: wire that after ids exist. */
export function templateFields(id: string): FormField[] {
  const t = FORM_TEMPLATES.find((x) => x.id === id) ?? FORM_TEMPLATES[0];
  const fields = t.fields();
  if (id === 'registration') {
    const team = fields.find((x) => x.label === 'Team name');
    const alone = fields.find((x) => x.label.startsWith('Are you joining'));
    if (team && alone) team.showIf = { fieldId: alone.id, equals: 'With a team' };
  }
  return fields;
}

/**
 * Test data for demo mode (NEXT_PUBLIC_USE_MOCK_FIREBASE=true).
 *
 * Two more festivals and a spread of activities that between them put every
 * screen of the portal in every state it can be in:
 *   open · closing within 48h · almost full · full · deadline passed ·
 *   happening now · finished with results · draft (organisers only) ·
 *   individual and team · online and on-ground · with guests, rulebook,
 *   custom questions and submissions (during and after registration).
 * Plus registrations, a pending team invite and a run of notifications for
 * the demo accounts, so My registrations, Home and the bell have something to show.
 *
 * Dates are relative to now, so the data never goes stale. Covers are the
 * site's own pictures, so nothing depends on another site being up.
 * Never imported outside demo mode.
 */
import type { EventGroup, EventItem, NotificationItem, Registration, UserProfile } from '@/types/portal';
import { samplePoster } from './samplePosters';

const DAY = 86400000;
const HOUR = 3600000;
const at = (ms: number) => new Date(Date.now() + ms).toISOString();
const days = (n: number) => at(n * DAY);
const hours = (n: number) => at(n * HOUR);

const ADMIN = 'user_super_admin_1';
export const DEMO_STUDENT_ID = 'user_student_1';

/** A member with plain access, to see the portal the way most people do. */
export const SEED_USERS: UserProfile[] = [
  {
    uid: DEMO_STUDENT_ID,
    email: '23f1000456@ds.study.iitm.ac.in',
    name: 'Riya Deshmukh',
    phone: '+91 9000012345',
    term: '26DS',
    house: 'Kaziranga House',
    region: 'Mumbai',
    allocatedRegion: 'Mumbai Region',
    level: 'Diploma',
    programme: 'BS Data Science & Applications',
    role: 'USER',
    createdAt: days(-60),
    updatedAt: days(-1),
    lastLoginAt: hours(-2),
  } as UserProfile,
  // One account per organiser role, so demo mode can show each role's own
  // portal (the role switcher picks the first account with that role).
  {
    uid: 'user_demo_admin',
    email: '23f1000610@ds.study.iitm.ac.in',
    name: 'Kabir Malhotra',
    phone: '+91 9000012346',
    term: '26DS',
    house: 'Kaziranga House',
    region: 'Delhi',
    allocatedRegion: 'Delhi Region',
    level: 'Degree',
    programme: 'BS Data Science & Applications',
    role: 'ADMIN',
    createdAt: days(-90),
    updatedAt: days(-1),
    lastLoginAt: hours(-5),
  } as UserProfile,
  {
    uid: 'user_demo_rc',
    email: '23f1000611@ds.study.iitm.ac.in',
    name: 'Sneha Iyer',
    phone: '+91 9000012347',
    term: '26DS',
    house: 'Kaziranga House',
    region: 'Bengaluru',
    allocatedRegion: 'Bengaluru Region',
    level: 'Diploma',
    programme: 'BS Data Science & Applications',
    role: 'RC',
    createdAt: days(-80),
    updatedAt: days(-2),
    lastLoginAt: hours(-1),
  } as UserProfile,
  {
    uid: 'user_demo_head',
    email: '23f1000612@ds.study.iitm.ac.in',
    name: 'Rohan Barua',
    phone: '+91 9000012348',
    term: '26DS',
    house: 'Kaziranga House',
    region: 'Kolkata',
    allocatedRegion: 'Kolkata Region',
    level: 'Foundation',
    programme: 'BS Data Science & Applications',
    role: 'COMMUNITY_HEAD',
    communitySlugs: ['grandmasters-guild', 'rangmanch'],
    createdAt: days(-70),
    updatedAt: days(-3),
    lastLoginAt: hours(-3),
  } as UserProfile,
];

export const SEED_GROUPS: EventGroup[] = [
  {
    id: 'rhinoGames27',
    name: 'Rhino Games 2027',
    description: 'A week of sport, online and on the ground: chess, cricket, badminton, a fitness streak and the house relay. Every region fields a side.',
    coverImageUrl: '/images/hero/rhino.webp',
    status: 'PUBLISHED',
    createdBy: ADMIN,
    createdAt: days(-20),
    updatedAt: days(-1),
  },
  {
    id: 'bihuUtsav27',
    name: 'Bihu Utsav',
    description: 'The house’s spring festival: dance, music, food from home and a story-writing contest, with the Assamese new year at its heart.',
    coverImageUrl: '/images/hero/kaziranga-day-1200.webp',
    status: 'PUBLISHED',
    createdBy: ADMIN,
    createdAt: days(-15),
    updatedAt: days(-2),
  },
];

const base = {
  createdBy: ADMIN,
  createdAt: days(-10),
  updatedAt: days(-1),
  hasBeenPublished: true,
  showOnWebsite: true,
  minimumTeamSize: null,
  maximumTeamSize: null,
  rulebookUrl: null,
  venueType: 'TEXT' as const,
};

export const SEED_EVENTS: EventItem[] = [
  // ─── Rhino Games ───
  {
    ...base,
    id: 'evt_chess_blitz',
    // Sample rounds, for testing "How it runs".
    rounds: [{ id: 'r1', name: 'Swiss rounds 1 to 3', when: 'Day 1, 7 pm', detail: '5+3 blitz on Lichess. Pairings appear a minute before each round.' }, { id: 'r2', name: 'Swiss rounds 4 and 5', when: 'Day 1, 8 pm', detail: 'The top eight boards after round five go through.' }, { id: 'r3', name: 'Final eight', when: 'Day 2, 7 pm', detail: 'Knockout matches, two games each; armageddon breaks a tie.' }],
    // Sample organisers, for testing the "Organised by" credit.
    organisers: [{ kind: 'PERSON', name: 'Kabir Malhotra' }],
    mainEventId: 'rhinoGames27',
    communitySlug: 'grandmasters-guild',
    name: 'Rhino Blitz: Online Chess Arena',
    description:
      '<p>Five rounds of 5+3 blitz on Lichess, Swiss pairing. Bring your sharpest openings: the top three boards earn points for their region.</p><ul><li>Rated or casual accounts both welcome</li><li>Fair-play checks run after every round</li></ul>',
    category: 'Sports & Fitness',
    startDateTime: days(4),
    endDateTime: at(4 * DAY + 3 * HOUR),
    // Closes within the day: the deadline shows in red and Home lists it under "needs you".
    registrationDeadline: hours(20),
    venue: 'lichess.org/tournament/kaziranga',
    venueType: 'LINK',
    registrationType: 'INDIVIDUAL',
    maximumParticipants: 64,
    rulebookUrl: 'https://lichess.org/swiss',
    coverImageUrl: samplePoster('chess'),
    status: 'PUBLISHED',
    currentRegistrationCount: 41,
    customQuestions: [
      { id: 'q_lichess', question: 'Your Lichess username', type: 'text', required: true },
      { id: 'q_rating', question: 'Roughly how strong are you?', type: 'radio', required: false, options: ['Just learning', 'Under 1500', '1500–1900', '1900+'] },
    ],
  },
  {
    ...base,
    id: 'evt_box_cricket',
    // Sample rounds, for testing "How it runs".
    rounds: [{ id: 'r1', name: 'League stage', when: 'Saturday morning', detail: 'Every team plays three 6-over matches; two points a win.' }, { id: 'r2', name: 'Semi-finals', when: 'Saturday afternoon', detail: 'Top four of the table: 1st plays 4th, 2nd plays 3rd.' }, { id: 'r3', name: 'Final', when: 'Saturday, 5 pm', detail: '8 overs a side under the lights.' }],
    // Sample organisers, for testing the "Organised by" credit.
    organisers: [{ kind: 'REGION', name: 'Mumbai' }, { kind: 'PERSON', name: 'Rohan Barua' }],
    mainEventId: 'rhinoGames27',
    name: 'Box Cricket League',
    description:
      '<p>Six-a-side box cricket, eight overs a side. Regions with members in the same city play on the ground; the rest stream the final.</p><p>Bring your own bat if you have one; balls and stumps are on us.</p>',
    category: 'Sports & Fitness',
    startDateTime: days(9),
    endDateTime: days(10),
    registrationDeadline: days(6),
    venue: 'Turf Park, Andheri West, Mumbai',
    registrationType: 'TEAM',
    minimumTeamSize: 6,
    maximumTeamSize: 8,
    maximumParticipants: 80,
    rulebookUrl: 'https://example.com/box-cricket-rules.pdf',
    coverImageUrl: samplePoster('box-cricket'),
    status: 'PUBLISHED',
    // Almost full: 3 seats left.
    currentRegistrationCount: 77,
  },
  {
    ...base,
    id: 'evt_badminton_doubles',
    mainEventId: 'rhinoGames27',
    name: 'Shuttle Showdown: Doubles',
    description: '<p>Doubles knockout across five cities. Every seat went in two days.</p>',
    category: 'Sports & Fitness',
    startDateTime: days(12),
    endDateTime: days(12),
    registrationDeadline: days(8),
    venue: 'Partner courts in Chennai, Bengaluru, Delhi, Kolkata and Patna',
    registrationType: 'TEAM',
    minimumTeamSize: 2,
    maximumTeamSize: 2,
    maximumParticipants: 32,
    coverImageUrl: samplePoster('badminton'),
    status: 'PUBLISHED',
    // Full.
    currentRegistrationCount: 32,
  },
  {
    ...base,
    id: 'evt_fitness_streak',
    mainEventId: 'rhinoGames27',
    name: '21-Day Fitness Streak',
    description:
      '<p>Move every day for 21 days: a walk, a run, a yoga flow. Post a photo of your tracker each week. It is happening right now, so registration has closed; the submission window is open for those taking part.</p>',
    category: 'Sports & Fitness',
    startDateTime: days(-6),
    endDateTime: days(15),
    registrationDeadline: days(-7),
    venue: 'Wherever you are',
    registrationType: 'INDIVIDUAL',
    maximumParticipants: null,
    coverImageUrl: samplePoster('fitness'),
    status: 'PUBLISHED',
    currentRegistrationCount: 118,
    requireSubmission: true,
    submissionTiming: 'AFTER_REGISTRATION',
    submissionDeadline: days(15),
    submissionInstructions: 'Share a link to a folder with one screenshot per week.',
    submissionRequirements: [
      { id: 'sr_week', label: 'Weekly tracker screenshots (link)', type: 'LINK', timing: 'AFTER_REGISTRATION', deadline: days(15), required: true },
    ],
  },
  {
    ...base,
    id: 'evt_house_relay',
    mainEventId: 'rhinoGames27',
    name: 'Great House Relay',
    description: '<p>Region against region, one kilometre each, logged on Strava. Results are in.</p>',
    category: 'Sports & Fitness',
    startDateTime: days(-14),
    endDateTime: days(-13),
    registrationDeadline: days(-16),
    venue: 'Strava club: Kaziranga Runners',
    registrationType: 'TEAM',
    minimumTeamSize: 4,
    maximumTeamSize: 6,
    maximumParticipants: 60,
    coverImageUrl: samplePoster('relay'),
    status: 'COMPLETED',
    currentRegistrationCount: 48,
    winner: 'Delhi Dashers',
    runnerUp1: 'Bengaluru Bolts',
    runnerUp2: 'Kolkata Comets',
    honourableMentions: 'Patna Pacers',
    resultsPublishedAt: days(-12),
  },
  {
    ...base,
    id: 'evt_kabaddi_draft',
    mainEventId: 'rhinoGames27',
    name: 'Kabaddi Exhibition (draft)',
    description: '<p>Still being planned: organisers see this, members do not.</p>',
    category: 'Sports & Fitness',
    startDateTime: days(25),
    endDateTime: days(25),
    registrationDeadline: days(20),
    venue: 'To be announced',
    registrationType: 'TEAM',
    minimumTeamSize: 7,
    maximumTeamSize: 10,
    maximumParticipants: 70,
    coverImageUrl: null,
    status: 'DRAFT',
    hasBeenPublished: false,
    currentRegistrationCount: 0,
  },

  // ─── Bihu Utsav ───
  {
    ...base,
    id: 'evt_bihu_dance',
    // Sample rounds, for testing "How it runs".
    rounds: [{ id: 'r1', name: 'Video round', when: 'Send by 28 Dec', detail: 'A three-minute rehearsal video from your team.' }, { id: 'r2', name: 'Live showcase', when: '2 Jan, 2 pm', detail: 'The best eight teams perform live on the house call; judges score rhythm, costume and joy.' }],
    // Sample organisers, for testing the "Organised by" credit.
    organisers: [{ kind: 'COMMUNITY', name: 'Rangmanch' }, { kind: 'REGION', name: 'Kolkata' }],
    mainEventId: 'bihuUtsav27',
    name: 'Bihu Naach: Dance Showcase',
    description:
      '<p>Teams of four to eight perform a three-minute Bihu or folk piece from their home state. Judged on rhythm, costume and joy.</p><p>Send a rehearsal video with your registration so the judges can plan the running order.</p>',
    category: 'Cultural & Arts',
    startDateTime: days(16),
    endDateTime: at(16 * DAY + 4 * HOUR),
    registrationDeadline: days(11),
    venue: 'meet.google.com/kzr-bihu-live',
    venueType: 'LINK',
    registrationType: 'TEAM',
    minimumTeamSize: 4,
    maximumTeamSize: 8,
    maximumParticipants: 96,
    rulebookUrl: 'https://example.com/bihu-naach-guidelines.pdf',
    coverImageUrl: samplePoster('bihu-dance'),
    status: 'PUBLISHED',
    currentRegistrationCount: 36,
    requireSubmission: true,
    submissionTiming: 'DURING_REGISTRATION',
    submissionRequirements: [
      { id: 'sr_video', label: 'Rehearsal video (link)', type: 'LINK', timing: 'DURING_REGISTRATION', required: true },
    ],
    hasGuests: true,
    guests: [
      { id: 'g_1', name: 'Dr. Mridula Bora', designation: 'Sattriya dancer and teacher, Guwahati', about: 'Thirty years on stage; she will judge and close the evening with a short piece.' },
      { id: 'g_2', name: 'Pranjal Saikia', designation: 'Dhol player', about: 'Leads the live dhol for the finale. Bring your dancing feet.' },
    ],
  },
  {
    ...base,
    id: 'evt_story_contest',
    // Sample rounds, for testing "How it runs".
    rounds: [{ id: 'r1', name: 'Submit your story', when: 'Till the deadline', detail: 'Up to 1,500 words on the theme, in Hindi or English.' }, { id: 'r2', name: 'Readings', when: 'Next Sunday', detail: 'The shortlisted writers read their stories aloud.' }],
    // Sample organisers, for testing the "Organised by" credit.
    organisers: [{ kind: 'PERSON', name: 'Sneha Iyer' }, { kind: 'PERSON', name: 'Riya Deshmukh' }],
    mainEventId: 'bihuUtsav27',
    name: 'Ghar ki Kahani: Short Story Contest',
    description:
      '<p>A story of 800–1500 words about home, in English or Hindi. Entries are read blind by three judges.</p>',
    category: 'Literary & Debating',
    startDateTime: days(3),
    endDateTime: days(20),
    registrationDeadline: days(14),
    venue: 'Online',
    registrationType: 'INDIVIDUAL',
    maximumParticipants: null,
    coverImageUrl: samplePoster('storytelling'),
    status: 'PUBLISHED',
    currentRegistrationCount: 23,
    requireSubmission: true,
    submissionTiming: 'AFTER_REGISTRATION',
    submissionDeadline: days(18),
    submissionRequirements: [
      { id: 'sr_story', label: 'Your story (Google Doc link)', type: 'LINK', timing: 'AFTER_REGISTRATION', deadline: days(18), required: true },
    ],
  },
  {
    ...base,
    id: 'evt_pitha_potluck',
    // Sample organisers, for testing the "Organised by" credit.
    organisers: [{ kind: 'REGION', name: 'Patna' }],
    mainEventId: 'bihuUtsav27',
    name: 'Pitha & Potluck Photo Contest',
    description: '<p>Cook something from home, photograph it, tell us who taught you. Closed early: we hit the entries we can judge.</p>',
    category: 'Cultural & Arts',
    startDateTime: days(5),
    endDateTime: days(7),
    registrationDeadline: days(-1),
    venue: 'Your kitchen',
    registrationType: 'INDIVIDUAL',
    maximumParticipants: 150,
    coverImageUrl: samplePoster('pitha'),
    status: 'CLOSED',
    currentRegistrationCount: 150,
  },
  {
    ...base,
    id: 'evt_music_antakshari',
    mainEventId: 'bihuUtsav27',
    communitySlug: 'rangmanch',
    name: 'Antakshari Night',
    description: '<p>Region against region, song for song, until someone runs out. Last year’s champions defend their title.</p>',
    category: 'Cultural & Arts',
    startDateTime: days(-30),
    endDateTime: days(-30),
    registrationDeadline: days(-32),
    venue: 'meet.google.com/kzr-antakshari',
    venueType: 'LINK',
    registrationType: 'TEAM',
    minimumTeamSize: 3,
    maximumTeamSize: 5,
    maximumParticipants: 50,
    coverImageUrl: samplePoster('antakshari'),
    status: 'COMPLETED',
    currentRegistrationCount: 45,
    winner: 'Lucknow Lyricists',
    runnerUp1: 'Hyderabad Harmonies',
    runnerUp2: 'Mumbai Melodies',
    resultsPublishedAt: days(-29),
  },
];

const reg = (
  id: string,
  event: EventItem,
  user: { uid: string; name: string; email: string; region: string },
  daysAgo: number,
  extra: Partial<Registration> = {}
): Registration => ({
  id,
  eventId: event.id,
  mainEventId: event.mainEventId,
  tenureId: '2026-2027',
  eventTitle: event.name,
  userId: user.uid,
  nameSnapshot: user.name,
  emailSnapshot: user.email,
  phoneSnapshot: '+91 9000012345',
  regionSnapshot: user.region,
  levelSnapshot: 'Diploma',
  programmeSnapshot: 'BS Data Science & Applications',
  registrationType: event.registrationType,
  status: 'CONFIRMED',
  createdAt: days(-daysAgo),
  updatedAt: days(-daysAgo),
  ...extra,
});

const ev = (id: string) => SEED_EVENTS.find((e) => e.id === id)!;
const student = { uid: DEMO_STUDENT_ID, name: 'Riya Deshmukh', email: '23f1000456@ds.study.iitm.ac.in', region: 'Mumbai' };
const admin = { uid: ADMIN, name: 'Amrutanshu Sahoo', email: '24f2002110@ds.study.iitm.ac.in', region: 'Kolkata' };

export const SEED_REGISTRATIONS: Registration[] = [
  // The student: a team captain, a story still to submit, a streak in progress, a past result.
  reg('reg_seed_s1', ev('evt_box_cricket'), student, 2, { teamId: 'reg_seed_s1', teamRole: 'INITIATOR', teamName: 'Mumbai Mavericks' }),
  reg('reg_seed_s2', ev('evt_story_contest'), student, 1),
  reg('reg_seed_s3', ev('evt_fitness_streak'), student, 8),
  reg('reg_seed_s4', ev('evt_music_antakshari'), student, 34, { teamId: 'reg_seed_s4', teamRole: 'INITIATOR', teamName: 'Mumbai Melodies' }),
  // The admin: one upcoming, one finished.
  reg('reg_seed_a1', ev('evt_chess_blitz'), admin, 1, { customAnswers: { q_lichess: 'rhino_rook', q_rating: '1500–1900' } }),
  reg('reg_seed_a2', ev('evt_house_relay'), admin, 18, { teamId: 'reg_seed_a2', teamRole: 'INITIATOR', teamName: 'Kolkata Comets' }),
];

export const SEED_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif_seed_invite',
    userId: DEMO_STUDENT_ID,
    title: 'Aarav invited you to a team',
    message: 'Join “Bengaluru Beats” for Bihu Naach: Dance Showcase. The team needs two more dancers.',
    type: 'TEAM_INVITE',
    linkUrl: '/dashboard/events/bihuUtsav27/subevents/evt_bihu_dance',
    read: false,
    createdAt: hours(-3),
  },
  {
    id: 'notif_seed_closing',
    userId: 'GLOBAL',
    title: 'Rhino Blitz closes tonight',
    message: 'Online chess, five rounds of blitz. 23 seats left.',
    type: 'EVENT',
    linkUrl: '/dashboard/events/rhinoGames27/subevents/evt_chess_blitz',
    read: false,
    createdAt: hours(-6),
    isGlobal: true,
  },
  {
    id: 'notif_seed_submit',
    userId: DEMO_STUDENT_ID,
    title: 'Your story is due in 18 days',
    message: 'Ghar ki Kahani: add your Google Doc link from My registrations.',
    type: 'WARNING',
    linkUrl: '/dashboard/my-registrations',
    read: false,
    createdAt: hours(-20),
  },
  {
    id: 'notif_seed_results',
    userId: 'GLOBAL',
    title: 'Relay results are out',
    message: 'Delhi Dashers take the Great House Relay. See where your region finished in the House cup.',
    type: 'SUCCESS',
    linkUrl: '/dashboard/events/rhinoGames27/subevents/evt_house_relay',
    read: false,
    createdAt: days(-2),
    isGlobal: true,
  },
  {
    id: 'notif_seed_confirmed',
    userId: DEMO_STUDENT_ID,
    title: 'You’re in: Box Cricket League',
    message: 'Team Mumbai Mavericks is registered. Invite at least five more players before the deadline.',
    type: 'SUCCESS',
    linkUrl: '/dashboard/events/rhinoGames27/subevents/evt_box_cricket',
    read: true,
    createdAt: days(-2),
  },
];

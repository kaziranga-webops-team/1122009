import type { Registration } from '@/types/portal';

export const LEVELS = ['Foundation', 'Diploma', 'Degree'];
export const PROGRAMMES = [
  'Data Science & Applications',
  'Diploma in Programming',
  'Diploma in Data Science',
  'Electronic Systems',
  'Management and Data Science',
  'Aeronautics and Space Technology',
];

export const STATUS: Record<Registration['status'], { label: string; tone: string }> = {
  CONFIRMED: { label: 'Confirmed', tone: 'bg-signal-live/12 text-signal-live' },
  WAITLISTED: { label: 'Waitlisted', tone: 'bg-signal-warn/15 text-signal-warn' },
  CANCELLED: { label: 'Cancelled', tone: 'bg-ink/[0.06] text-ink-muted' },
};

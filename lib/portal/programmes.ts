/** The BS degrees a member can be in: the one list for the forms, the profile and the organisers' filter. */
export const PROGRAMMES = [
  'Data Science & Applications',
  'Electronic Systems',
  'Management and Data Science',
  'Aeronautics and Space Technology',
];

/** Older ways the same degree was saved. */
const ALSO: Record<string, string> = {
  'data science': 'Data Science & Applications',
  'data science and applications': 'Data Science & Applications',
};

/**
 * A saved programme as it is offered today: "BS Data Science" becomes the
 * degree's full name, and a diploma (a level, no longer offered as a programme)
 * becomes '' so the member picks their degree. Anything else is kept.
 */
export function currentProgramme(saved?: string | null): string {
  const plain = (saved || '').trim().replace(/^BS\s+(in\s+)?/i, '');
  if (/^diploma\b/i.test(plain)) return '';
  const key = plain.toLowerCase();
  return ALSO[key] ?? PROGRAMMES.find((p) => p.toLowerCase() === key) ?? plain;
}

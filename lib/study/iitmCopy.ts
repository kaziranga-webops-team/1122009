import type { IitmLink } from "@/lib/study/iitm";

/** The words the IITM corner puts on a link: a short name and one plain line. */

/**
 * A short name for a link on a small card: no "(Looker/Data Studio)" asides,
 * and no "Sep 2026 term - " prefix when what follows says what it is. The
 * full name stays on hover and for screen readers.
 */
function shortTitle(title: string): string {
  let t = title.replace(/\s*\([^)]*\)\s*/g, " ").trim();
  const parts = t.split(/\s+[-–—]\s+/);
  if (parts.length > 1 && parts[parts.length - 1].length >= 8) t = parts[parts.length - 1];
  return t.charAt(0).toUpperCase() + t.slice(1);
}

const MONTHS: Record<string, string> = { jan: "January", may: "May", sep: "September", sept: "September" };

/**
 * The words on a "Most used" card: a short name and one line on what is
 * there, written for students. Matched by what the link is, so it holds when
 * the link itself changes term; anything else keeps its portal text.
 */
export function cardCopy(link: IitmLink): { title: string; description: string } {
  const t = link.title.toLowerCase();
  if (/student portal/.test(t)) return { title: "Student portal", description: "Courses, announcements and progress" };
  if (/syllabus/.test(t)) {
    // "Sep 2026 term - Exam syllabus and mode" → "September 2026 term"
    const m = link.title.match(/\b(jan|may|sept?)\w*\s+(\d{4})\b/i);
    const term = m ? `${MONTHS[m[1].toLowerCase()]} ${m[2]} term` : "this term";
    return { title: "Exam syllabus and mode", description: `For the ${term}` };
  }
  if (/oppe/.test(t)) return { title: "OPPE and exams", description: "The link for each exam and OPPE, by subject." };
  if (/student data|looker|data studio/.test(t)) return { title: "Student Data (Looker Studio)", description: "All your scores in one place" };
  if (/score/.test(t)) return { title: "Score Checker", description: describe(link) };
  return { title: shortTitle(link.title), description: describe(link) };
}

/**
 * Shorter words for the lines the student-life links came with ("" shows none).
 * Matched on the whole old line, so one rewritten in the portal is shown as written.
 */
const SHORTER: Record<string, string> = {
  "Workshops and masterclasses from Paradox, in your city": "Moments from Paradox",
  "Your roles, events, houses and societies in one place": "Your roles and events",
  "Vote in student elections, and see house and society roles": "",
  "Event recordings and showcases from across the programme": "Event recordings and showcases",
  "The programme's announcement channel for activities": "Announcements for activities",
};

/**
 * A plain line on what a link is, for links the portal lists without one
 * ("Score Checker"). Matched by what the link is, so it holds when the
 * link changes term. Links that come with their own line keep it.
 */
export function describe(link: IitmLink): string {
  if (link.description in SHORTER) return SHORTER[link.description];
  if (link.description) return link.description;
  const t = link.title.toLowerCase();
  if (/score/.test(t)) return "Your latest quiz and exam scores";
  if (/syllabus/.test(t)) return "What each exam covers this term, and whether it is in person or online.";
  if (/hall ticket/.test(t)) return "Your hall ticket for each in-person exam.";
  if (/oppe/.test(t)) return "The link for each exam and OPPE, by subject.";
  if (/student data|looker|data studio/.test(t)) return "Your scores and records for every subject, in one report.";
  if (/student portal|dashboard/.test(t)) return "Your courses, announcements and progress.";
  if (/grievance/.test(t)) return "Raise a problem with the programme office.";
  if (/placement/.test(t)) return "Jobs and internships through the programme.";
  return "";
}

/** What an official link needs to open: a new tab, except for an email address. */
export const external = (url: string) => (url.startsWith("mailto:") ? {} : { target: "_blank", rel: "noopener noreferrer" });

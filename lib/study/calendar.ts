"use client";

import { useFeed } from "@/lib/core/feeds";

/** One date on the IIT Madras BS academic calendar (Website → Academic calendar in the portal). */
export type AcademicDate = {
  title: string;
  kind: string;
  /** YYYY-MM-DD */
  starts_on: string;
  /** YYYY-MM-DD, or '' for a single day. */
  ends_on: string;
  audience: string;
  term: string;
  note: string;
  url: string;
};

/** The dates worth studying for: highlighted on the calendar, with a countdown in the Study zone. */
export const EXAM_KINDS = ["Quiz", "OPPE", "End term", "Exam"];

export const OFFICIAL_CALENDAR = "https://study.iitm.ac.in/ds/academic_calendar.html";

/** Colours per kind, from the site's own palette. */
export const KIND_COLOURS: Record<string, { bg: string; ink: string }> = {
  Quiz: { bg: "#c8102e", ink: "#fff" },
  OPPE: { bg: "#2343b8", ink: "#fff" },
  "End term": { bg: "#1c130c", ink: "#f6b51e" },
  Exam: { bg: "#e2387a", ink: "#fff" },
  Results: { bg: "#0f5e48", ink: "#f5e9cf" },
  Registration: { bg: "#f6b51e", ink: "#1c130c" },
  Term: { bg: "#9c5d14", ink: "#fff" },
  Deadline: { bg: "#e3a936", ink: "#1c130c" },
};
export const kindColour = (kind: string) => KIND_COLOURS[kind] ?? { bg: "#ebd9b2", ink: "#1c130c" };

/** Today in India, as YYYY-MM-DD. */
export function todayInIndia(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

/** Whole days from one YYYY-MM-DD to another (negative when it has passed). */
export function daysBetween(from: string, to: string): number {
  const a = Date.UTC(+from.slice(0, 4), +from.slice(5, 7) - 1, +from.slice(8, 10));
  const b = Date.UTC(+to.slice(0, 4), +to.slice(5, 7) - 1, +to.slice(8, 10));
  return Math.round((b - a) / 86400000);
}

/** "Today", "Tomorrow", "in 5 days", "in 3 weeks". */
export function countdown(days: number): string {
  if (days <= 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days < 14) return `in ${days} days`;
  const weeks = Math.floor(days / 7);
  return `in ${weeks} week${weeks === 1 ? "" : "s"}`;
}

/** "Sun 15 Nov" or, with the year, "Sun 15 Nov 2026". */
export function showDay(day: string, withYear = false): string {
  const d = new Date(Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10)));
  return d.toLocaleDateString("en-IN", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short", ...(withYear ? { year: "numeric" } : {}) });
}

/** Does a date concern this audience? "Everyone" dates concern all. */
export const forAudience = (d: AcademicDate, audience: string) =>
  audience === "All" || d.audience === audience || d.audience === "Everyone";

/**
 * The exams coming up for term students (quizzes, OPPEs, end terms), soonest
 * first: the Study zone's countdown. A window that has begun but not ended
 * still counts.
 */
export function upcomingExams(dates: AcademicDate[], within = 21, audience = "Term students"): (AcademicDate & { days: number })[] {
  const today = todayInIndia();
  return dates
    .filter((d) => EXAM_KINDS.includes(d.kind) && forAudience(d, audience))
    .map((d) => ({ ...d, days: daysBetween(today, d.starts_on), last: d.ends_on || d.starts_on }))
    .filter((d) => d.days <= within && daysBetween(today, d.last) >= 0)
    .sort((a, b) => a.days - b.days);
}

/** The calendar, shared across pages for the visit. */
/** What kind of date a Google Calendar title is, in the calendar's own words. */
export function kindFromTitle(title: string): string {
  const t = title.toLowerCase();
  if (/deadline|last date|due/.test(t)) return "Deadline";
  if (/oppe/.test(t)) return "OPPE";
  if (/quiz/.test(t)) return "Quiz";
  if (/end ?term|et/.test(t)) return "End term";
  if (/exam/.test(t)) return "Exam";
  if (/result/.test(t)) return "Results";
  if (/registration|register/.test(t)) return "Registration";
  return "Term";
}

type GoogleEvent = { title: string; start: string; end: string | null; description?: string };
const istDay = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(iso));

/**
 * Every academic date the site knows, for the Study zone and the IITM corner
 * alike: the programme's public Google Calendar (deadlines, quizzes, OPPEs,
 * kept current by IITM) plus anything added by hand in the portal
 * (Website → Academic calendar). A date in both is shown once.
 */
export function useAcademicDates(): AcademicDate[] | undefined {
  const rows = useFeed<AcademicDate[]>("/api/academic-dates");
  const google = useFeed<GoogleEvent[]>("/api/iitm-calendar");
  if (!Array.isArray(rows) && !Array.isArray(google)) return undefined;
  const fromGoogle: AcademicDate[] = (Array.isArray(google) ? google : []).map((e) => {
    const starts = istDay(e.start);
    const ends = e.end ? istDay(e.end) : "";
    return { title: e.title, kind: kindFromTitle(e.title), starts_on: starts, ends_on: ends !== starts ? ends : "", audience: "Everyone", term: "", note: e.description ?? "", url: "" };
  });
  // The same event comes from both sources worded differently ("OPPE2 Day1"
  // and "OPPE 2, day 2"), so a Google event is dropped when the portal already
  // has the same kind of event (an OPPE, a quiz, an end term…) on that day, or
  // the same title once spaces and punctuation are ignored. The portal's row
  // wins: it carries the term, audience and note. Plain "Term" items are only
  // matched by title, since two different ones can share a day.
  const portal = Array.isArray(rows) ? rows : [];
  const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9]/g, "");
  const sameDay = new Set(portal.filter((d) => d.kind && d.kind !== "Term").map((d) => `${d.starts_on}|${d.kind}`));
  const sameTitle = new Set(portal.map((d) => `${d.starts_on}|${norm(d.title)}`));
  const seen = new Set<string>();
  return [...portal, ...fromGoogle.filter((d) => !sameTitle.has(`${d.starts_on}|${norm(d.title)}`) && !(d.kind !== "Term" && sameDay.has(`${d.starts_on}|${d.kind}`)))].filter((d) => {
    const k = `${d.starts_on}|${norm(d.title)}`;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

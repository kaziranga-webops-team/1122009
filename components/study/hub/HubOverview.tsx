"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";
import Link from "next/link";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { ArrowRight, Briefcase, CalendarDays, Cpu, Database, Landmark, Plane, Users, type LucideIcon } from "lucide-react";
import PageHero from "@/components/kz/PageHero";
import { useStudyLinks } from "@/components/study/hub/parts";
import { GRADING_DOCUMENTS, PROGRAMMES, STUDENT_HANDBOOKS, STUDY_CIRCLE, getHubHref, getHubItem, withLiveLinks } from "@/lib/study/hub";
import { useCourseChannels, useIitmLinks, type IitmLink } from "@/lib/study/iitm";
import { cardCopy, external } from "@/lib/study/iitmCopy";
import { linkIcon } from "@/components/iitm/linkIcon";
import { useFeed } from "@/lib/core/feeds";
import { countdown, showDay, upcomingExams, useAcademicDates } from "@/lib/study/calendar";
import AcademicCalendar from "@/components/study/hub/AcademicCalendar";
import ReportLink from "@/components/study/ReportLink";
import { CalculatorIcon, ChannelsIcon, NotesIcon, RevisionIcon } from "@/components/study/hub/StudyIcons";
import { ProgrammeFolder } from "@/components/study/hub/ProgrammeFolder";
import { TINTS, type Hue } from "@/components/study/hub/tints";

/** The four things students come to the Study zone for, each on its own colour. */
const DOORS: { slug: string; title: string; line: string; Icon: ComponentType<{ className?: string }>; ground: string; ink: string; tile: string; offset: string }[] = [
  { slug: "notes", title: "Notes", line: "Notes, cheat sheets and past papers by subject.", Icon: NotesIcon, ground: "#f6b51e", ink: "#1c130c", tile: "#1c130c", offset: "#e2387a" },
  { slug: "revision-sessions", title: "Revision sessions", line: "Live revision before exams, and every recording.", Icon: RevisionIcon, ground: "#0f5e48", ink: "#f6b51e", tile: "#f6b51e", offset: "#1c130c" },
  { slug: "youtube-channels", title: "YouTube channels", line: "The YouTube channel for each course.", Icon: ChannelsIcon, ground: "#2343b8", ink: "#f6b51e", tile: "#f6b51e", offset: "#e2387a" },
  { slug: "grade-calculator", title: "GPA calculator", line: "Your term GPA and updated CGPA.", Icon: CalculatorIcon, ground: "#c8102e", ink: "#f5e9cf", tile: "#f6b51e", offset: "#1c130c" },
]

interface Session {
  Subject: string;
  Held_at: string;
  URL: string;
}

/** What a door can say today, from data the page already has: the next revision session, how many course channels. */
function useDoorLines(): Record<string, string | undefined> {
  const sessions = useFeed<Session[]>("/api/revision-sessions");
  const channels = useCourseChannels();
  const now = Date.now();
  const next = (Array.isArray(sessions) ? sessions : [])
    .filter((s) => s.URL && s.Held_at && new Date(s.Held_at).getTime() > now)
    .sort((a, b) => new Date(a.Held_at).getTime() - new Date(b.Held_at).getTime())[0];
  return {
    "revision-sessions": next ? `Next: ${next.Subject}, ${new Date(next.Held_at).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Kolkata" })}` : undefined,
    "youtube-channels": channels.length ? `${channels.length} course channels, one for each subject.` : undefined,
  };
}

/**
 * One of the four doors: a coloured card with its icon on a tile. The icon
 * moves when the card is hovered or focused, and once, in turn, when the
 * row first comes into view (that is how a phone sees it move).
 */
function Door({ d, line, index }: { d: (typeof DOORS)[number]; line?: string; index: number }) {
  const ref = useRef<HTMLAnchorElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.6 });
  const still = useReducedMotion();
  const [hover, setHover] = useState(false);
  const [intro, setIntro] = useState(false);

  useEffect(() => {
    if (!seen || still) return;
    const start = window.setTimeout(() => setIntro(true), 250 + index * 160);
    const stop = window.setTimeout(() => setIntro(false), 1500 + index * 160);
    return () => {
      window.clearTimeout(start);
      window.clearTimeout(stop);
    };
  }, [seen, still, index]);

  const play = !still && (hover || intro);
  const on = () => setHover(true);
  const off = () => setHover(false);

  return (
    <Link
      ref={ref}
      href={getHubHref(getHubItem(d.slug))}
      onMouseEnter={on}
      onMouseLeave={off}
      onFocus={on}
      onBlur={off}
      className="kz-focus group relative flex h-full min-h-[9.5rem] flex-col overflow-hidden rounded-[1.25rem] p-3.5 shadow-[0_22px_34px_-28px_rgba(28,19,12,0.8)] transition-transform duration-500 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1.5 sm:min-h-[11rem] sm:rounded-[1.5rem] sm:p-5 md:min-h-[12rem]"
      style={{ background: d.ground, color: d.ink }}
    >
      <motion.span
        initial="rest"
        animate={play ? "play" : "rest"}
        className="grid h-11 w-11 place-items-center rounded-[0.9rem] sm:h-14 sm:w-14 sm:rounded-[1.1rem]"
        style={{ color: d.tile, background: "rgba(255,255,255,0.16)" }}
      >
        <d.Icon className="h-6 w-6 sm:h-8 sm:w-8" />
      </motion.span>
      <span className="mt-auto pt-3 sm:pt-4">
        <span className="kz-display kz-offset block text-[1.15rem] leading-[0.95] sm:text-[clamp(1.3rem,1.9vw,1.75rem)]" style={{ ["--offset" as string]: d.offset }}>
          {d.title}
        </span>
        {/* Two lines kept for every card, so the titles line up across the row. */}
        <span className="mt-1.5 line-clamp-2 block min-h-[2.6em] text-[0.78rem] leading-snug opacity-90 sm:text-[0.85rem]">{line ?? d.line}</span>
      </span>
    </Link>
  );
}

/** Each programme's folder: its hue and icon. */
const FOLDERS: Record<string, { hue: Hue; icon: LucideIcon }> = {
  ds: { hue: "forest", icon: Database },
  es: { hue: "cobalt", icon: Cpu },
  ae: { hue: "red", icon: Plane },
  mg: { hue: "marigold", icon: Briefcase },
};

/**
 * Each programme's handbook and this term's grading document, the first
 * thing on the page: one folder per programme, its two documents inside.
 */
function useHandbookLinks() {
  const rows = useStudyLinks();
  return {
    handbooks: withLiveLinks(STUDENT_HANDBOOKS, rows, "Student Handbook"),
    grading: withLiveLinks(GRADING_DOCUMENTS, rows, "Grading Doc"),
  };
}

/** "Link out of date?" for the handbooks and grading documents. */
function ReportHandbooks() {
  const { handbooks, grading } = useHandbookLinks();
  return (
    <ReportLink
      page="study"
      links={PROGRAMMES.flatMap((p) => [
        { title: `${p.name}: student handbook`, url: handbooks.find((d) => d.programme === p.id)?.url ?? "" },
        { title: `${p.name}: grading document`, url: grading.find((d) => d.programme === p.id)?.url ?? "" },
      ]).filter((l) => l.url)}
    />
  );
}

function Handbooks() {
  const { handbooks, grading } = useHandbookLinks();
  return (
    <section aria-labelledby="handbooks" className="space-y-3">
      <div>
        <h2 id="handbooks" className="kz-serif text-[1.45rem] leading-tight sm:text-[1.9rem]">
          Handbooks and grading
        </h2>
        <p className="mt-0.5 text-[0.88rem] text-[#5e4a35] sm:text-[0.95rem]">
          Your programme&rsquo;s rules, and how each course is graded this term.
        </p>
      </div>
      <ul className="grid grid-cols-2 gap-3 pt-1 sm:gap-5 lg:grid-cols-4">
        {PROGRAMMES.map((p) => (
          <li key={p.id}>
            <ProgrammeFolder
              name={p.name}
              short={p.short}
              hue={(FOLDERS[p.id] ?? FOLDERS.ds).hue}
              icon={(FOLDERS[p.id] ?? FOLDERS.ds).icon}
              pages={[
                { label: "Handbook", url: handbooks.find((d) => d.programme === p.id)?.url },
                { label: "Grading", url: grading.find((d) => d.programme === p.id)?.url },
              ]}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Two more official pages for studying, after the four most-used ones, each in a few words. */
const FOR_STUDY = [
  { what: /oppe/i, line: "The link for each subject" },
  { what: /course planner/i, line: "Plan your next courses" },
];

/** The icons' colours, in order: the house's own, pale enough to sit beside the bright tools. */
const ICON_HUES: Hue[] = ["cobalt", "marigold", "red", "forest", "marigold", "cobalt"];

/**
 * The official pages students need while studying, each with its icon, and
 * the way into the IITM corner. Six at most: beside the four tools it stands
 * exactly as tall as they do.
 */
function IitmCard({ links: first }: { links: IitmLink[] }) {
  const all = useIitmLinks(first).filter((l) => l.url);
  const key = all.filter((l) => l.key).slice(0, 4);
  const links = [
    // "Courses, announcements and progress" would take two lines here.
    ...key.map((l) => ({ ...l, ...cardCopy(l), ...(/student portal/i.test(l.title) && { description: "Courses and announcements" }), full: l.title })),
    ...FOR_STUDY.flatMap(({ what, line }) => {
      const l = all.find((x) => what.test(x.title) && !key.includes(x));
      return l ? [{ ...l, ...cardCopy(l), description: line, full: l.title }] : [];
    }),
  ];
  return (
    <section aria-labelledby="iitm-card" className="flex flex-1 flex-col rounded-[1.5rem] border border-[#1c130c]/10 bg-[#fffaf0] p-5">
      <h2 id="iitm-card" className="flex items-center gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[0.9rem] bg-[#2343b8] text-[#f6b51e]">
          <Landmark size={21} strokeWidth={1.8} aria-hidden="true" />
        </span>
        <span className="kz-serif text-[1.45rem] leading-tight sm:text-[1.6rem]">IITM corner</span>
      </h2>
      <ul className="-mx-2 my-3 grid flex-1 auto-rows-fr gap-x-2 gap-y-1 sm:grid-cols-2">
        {links.map((l, i) => {
          const Icon = linkIcon(l.full);
          const tint = TINTS[ICON_HUES[i % ICON_HUES.length]];
          return (
            <li key={l.url}>
              <a href={l.url} {...external(l.url)} title={l.full} className="kz-focus group flex h-full items-center gap-3 rounded-2xl px-2 py-2 transition-colors duration-500 ease-out hover:bg-[#1c130c]/[0.05]">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[0.9rem]" style={{ background: tint.front, color: tint.deep }}>
                  <Icon size={21} strokeWidth={1.8} aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[1rem] font-semibold leading-snug text-[#1c130c]">{l.title}</span>
                  {l.description && <span className="block text-[0.86rem] leading-snug text-[#5e4a35]">{l.description}</span>}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
      <Link href="/iitm" className="kz-focus inline-flex min-h-10 items-center gap-1.5 self-start text-[0.95rem] font-bold text-[#2343b8] hover:underline">
        Every official link <ArrowRight size={15} aria-hidden="true" />
      </Link>
    </section>
  );
}

/** A small button to the calendar, naming the next exam when one is a month away or less. */
function ComingUp() {
  const dates = useAcademicDates();
  const next = upcomingExams(dates ?? [], 30)[0];
  return (
    <a
      href="#calendar"
      className="kz-focus group inline-flex max-w-full items-center gap-2 rounded-full bg-[#1c130c] py-2 pl-3.5 pr-4 text-[0.9rem] text-[#f5e9cf] transition-transform duration-300 hover:-translate-y-0.5"
    >
      <CalendarDays size={17} className="shrink-0 text-[#f6b51e]" aria-hidden="true" />
      {next ? (
        <span className="truncate">
          <span className="font-semibold">{next.title}</span>
          <span className="opacity-75"> · {showDay(next.starts_on)} · {countdown(next.days)}</span>
        </span>
      ) : (
        <span className="font-semibold">Academic calendar</span>
      )}
      <ArrowRight size={15} className="shrink-0" aria-hidden="true" />
    </a>
  );
}

/** The study circle, under the official links. */
function StudyCircle() {
  return (
    <a
      href={STUDY_CIRCLE.url}
      target="_blank"
      rel="noopener noreferrer"
      className="kz-focus kz-halftone group flex flex-col gap-5 rounded-[1.5rem] bg-[#e2387a] p-6 text-[#fff8ec] transition-transform duration-500 hover:-translate-y-1 md:flex-row md:items-center md:gap-8 md:p-8"
      style={{ ["--dot" as string]: "rgba(90,0,30,0.3)" }}
    >
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-3">
          <Users size={26} className="shrink-0 text-[#f6b51e]" aria-hidden="true" />
          <span className="kz-h2 kz-offset text-[1.7rem] text-[#f6b51e] md:text-[2rem]" style={{ ["--offset" as string]: "#1c130c" }}>
            {STUDY_CIRCLE.label}
          </span>
          <span className="rounded-full bg-[#1c130c] px-3 py-1 text-[0.78rem] font-semibold text-[#f6b51e]">Open to all BS students</span>
        </span>
        <span className="mt-3 block max-w-2xl text-[0.95rem] opacity-95">{STUDY_CIRCLE.description}</span>
      </span>
      <span className="inline-flex h-12 shrink-0 items-center gap-2 self-start rounded-full bg-[#1c130c] px-6 font-semibold text-[#f6b51e] md:self-center">
        Join <ArrowRight size={16} aria-hidden="true" />
      </span>
    </a>
  );
}

/**
 * The Study zone, in the order students need it: the next exam, each
 * programme's handbook and grading, the four tools beside the official
 * links, the calendar across the page, then the study circle as a strip.
 */
export default function HubOverview({ links: iitmLinks }: { links: IitmLink[] }) {
  const lines = useDoorLines();
  return (
    <>
      <PageHero ground="forest" title={["Study zone"]} intro="Notes, revision sessions, course channels and grade tools for the IIT Madras BS degree." />

      <div className="mx-auto max-w-[90rem] space-y-12 px-5 pb-24 pt-4 sm:px-8 md:space-y-14 md:px-12 md:pb-32">
        <div className="space-y-4">
          <ComingUp />
          <Handbooks />
        </div>

        {/* The four tools, two by two, beside the official links. */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-8">
          <div className="min-w-0">
            <h2 className="kz-serif mb-3 text-[1.45rem] leading-tight sm:text-[1.9rem]">Study tools</h2>
            <ul className="grid grid-cols-2 gap-3 sm:gap-4" aria-label="Study tools">
              {DOORS.map((d, i) => (
                <li key={d.slug}>
                  <Door d={d} line={lines[d.slug]} index={i} />
                </li>
              ))}
            </ul>
          </div>
          <div className="flex min-w-0 flex-col lg:pt-[calc(1.9rem*1.25+0.75rem)]">
            <IitmCard links={iitmLinks} />
          </div>
        </div>

        {/* The calendar across the page, then the study circle as a strip. */}
        <div className="space-y-4">
          <AcademicCalendar />
          <ReportHandbooks />
        </div>
        <StudyCircle />
      </div>
    </>
  );
}

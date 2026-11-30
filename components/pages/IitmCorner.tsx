"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, Briefcase, CalendarDays, GraduationCap, LifeBuoy, PenLine, ScrollText, Sparkles, type LucideIcon } from "lucide-react";
import KzHeader from "@/components/kz/KzHeader";
import KzFooter from "@/components/kz/KzFooter";
import PageHero from "@/components/kz/PageHero";
import { groupLinks, useIitmLinks, type IitmLink } from "@/lib/iitm";
import { HERITAGE, type Heritage } from "@/lib/heritage";
import { countdown, showDay, upcomingExams, useAcademicDates } from "@/lib/study/calendar";

const ICONS: Record<string, LucideIcon> = {
  "Your account": GraduationCap,
  Exams: PenLine,
  "Rules and guidelines": ScrollText,
  Help: LifeBuoy,
  "Student life": Sparkles,
  Careers: Briefcase,
};

/** The colours the Study zone's doors use, in turn, so the two pages read as one place. */
const DOOR_STYLES: { art: Heritage; ground: string; ink: string; offset: string }[] = [
  { art: HERITAGE.elephant, ground: "#2343b8", ink: "#f6b51e", offset: "#e2387a" },
  { art: HERITAGE.hoopoe, ground: "#f6b51e", ink: "#1c130c", offset: "#e2387a" },
  { art: HERITAGE.waqwaq, ground: "#0f5e48", ink: "#f6b51e", offset: "#1c130c" },
  { art: HERITAGE.parrot, ground: "#c8102e", ink: "#f5e9cf", offset: "#1c130c" },
];

const external = (url: string) => (url.startsWith("mailto:") ? {} : { target: "_blank", rel: "noopener noreferrer" });

/** One of the most-used links, as a door like the Study zone's. */
function Door({ link, i }: { link: IitmLink; i: number }) {
  const d = DOOR_STYLES[i % DOOR_STYLES.length];
  return (
    <a
      href={link.url}
      {...external(link.url)}
      className="kz-focus group relative flex h-full min-h-[11rem] flex-col overflow-hidden rounded-[1.5rem] p-4 shadow-[0_22px_34px_-28px_rgba(28,19,12,0.8)] transition-transform duration-500 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1.5 sm:p-5 md:min-h-[12.5rem]"
      style={{ background: d.ground, color: d.ink }}
    >
      <span className="flex items-start justify-between gap-3">
        <figure className="kz-cutout w-[4.25rem] shrink-0 rotate-[-4deg] transition-transform duration-500 group-hover:rotate-[3deg] group-hover:scale-105 sm:w-[5rem]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={d.art.src} alt="" loading="lazy" className="aspect-square w-full object-cover" />
        </figure>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full transition-transform duration-500 group-hover:rotate-45" style={{ background: "rgba(255,255,255,0.18)" }}>
          <ArrowUpRight size={18} aria-hidden="true" />
        </span>
      </span>
      <span className="mt-auto pt-4">
        <span className="kz-display kz-offset block text-[clamp(1.3rem,1.9vw,1.75rem)] leading-[0.95]" style={{ ["--offset" as string]: d.offset }}>
          {link.title}
        </span>
        <span className="mt-1.5 line-clamp-2 block min-h-[2.6em] text-[0.85rem] leading-snug opacity-90">{link.description}</span>
      </span>
    </a>
  );
}

/** The next exam within a month, as the Study zone shows it. */
function ComingUp() {
  const dates = useAcademicDates();
  const next = upcomingExams(dates ?? [], 30)[0];
  return (
    <Link
      href="/study#calendar"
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
      <ArrowRight size={15} className="shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
    </Link>
  );
}

/**
 * IITM corner: every official IIT Madras BS link a student needs, grouped by
 * what it's for, laid out like the Study zone so the two read as one place.
 * Study material lives in the Study zone; this is the programme.
 */
export default function IitmCorner() {
  const links = useIitmLinks();
  const groups = groupLinks(links);
  const key = links.filter((l) => l.key && l.url).slice(0, 4);

  return (
    <div className="kz-font kz-paper min-h-screen bg-[#f5e9cf] text-[#1c130c] selection:bg-[#c8102e]/20">
      <KzHeader />
      <main>
        <PageHero
          ground="cobalt"
          title={["IITM corner"]}
          intro="The official IIT Madras BS links in one place: your portal, exams, rules, help and student life."
        />

        <div className="mx-auto max-w-[90rem] space-y-14 px-5 pb-24 pt-4 sm:px-8 md:px-12 md:pb-32">
          <div className="space-y-4">
            <ComingUp />
            {key.length > 0 && (
              <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4" aria-label="Most used">
                {key.map((l, i) => (
                  <li key={l.url}>
                    <Door link={l} i={i} />
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="space-y-6">
            <div className="grid min-w-0 grid-cols-1 content-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {groups.map((g) => {
                const Icon = ICONS[g.title] ?? ScrollText;
                return (
                  <section key={g.title} aria-labelledby={`g-${g.title}`} className="rounded-[1.5rem] border border-[#1c130c]/10 bg-[#fffaf0] p-5">
                    <h2 id={`g-${g.title}`} className="flex items-center gap-2.5">
                      <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#1c130c] text-[#f6b51e]">
                        <Icon size={17} aria-hidden="true" />
                      </span>
                      <span className="kz-serif text-[1.4rem]">{g.title}</span>
                    </h2>
                    <ul className="mt-3 space-y-1">
                      {g.links.map((l) => (
                        <li key={l.url}>
                          <a
                            href={l.url}
                            {...external(l.url)}
                            className="kz-focus group flex items-start justify-between gap-3 rounded-xl px-2 py-2 hover:bg-[#1c130c]/5"
                          >
                            <span className="min-w-0">
                              <span className="block text-[0.92rem] font-semibold leading-tight">{l.title}</span>
                              {l.description && <span className="mt-0.5 block text-[0.82rem] leading-snug text-[#5e4a35]">{l.description}</span>}
                            </span>
                            <ArrowUpRight size={15} className="mt-0.5 shrink-0 text-[#5e4a35] group-hover:text-[#2343b8]" aria-hidden="true" />
                          </a>
                        </li>
                      ))}
                    </ul>
                  </section>
                );
              })}
            </div>

            <p className="text-[0.9rem] text-[#5e4a35]">
              Links change between terms. If one looks out of date, the official portal at study.iitm.ac.in is always right.
            </p>
          </div>
        </div>
      </main>
      <KzFooter />
    </div>
  );
}

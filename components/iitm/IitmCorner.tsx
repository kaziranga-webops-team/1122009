"use client";

import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  Briefcase,
  CalendarCheck,
  GraduationCap,
  LifeBuoy,
  MessageCircle,
  Newspaper,
  PenLine,
  PlayCircle,
  ScrollText,
  Search,
  Sparkles,
  Ticket,
  Users,
  Vote,
  X,
  type LucideIcon,
} from "lucide-react";
import KzHeader from "@/components/kz/header/KzHeader";
import KzFooter from "@/components/kz/KzFooter";
import PageHero from "@/components/kz/PageHero";
import { groupLinks, useIitmLinks, type IitmLink } from "@/lib/study/iitm";
import OfficialChannels from "@/components/iitm/OfficialChannels";
import ReportLink from "@/components/study/ReportLink";

const ICONS: Record<string, LucideIcon> = {
  "Your account": GraduationCap,
  Exams: PenLine,
  "Rules and guidelines": ScrollText,
  Help: LifeBuoy,
  "Student life": Sparkles,
  Careers: Briefcase,
};

const external = (url: string) => (url.startsWith("mailto:") ? {} : { target: "_blank", rel: "noopener noreferrer" });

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
function cardCopy(link: IitmLink): { title: string; description: string } {
  const t = link.title.toLowerCase();
  if (/student portal/.test(t)) return { title: "Student portal", description: "Your dashboard: courses, announcements and your progress." };
  if (/syllabus/.test(t)) {
    // "Sep 2026 term - Exam syllabus and mode" → "September 2026 term"
    const m = link.title.match(/\b(jan|may|sept?)\w*\s+(\d{4})\b/i);
    const term = m ? `${MONTHS[m[1].toLowerCase()]} ${m[2]} term` : "this term";
    return { title: "Exam syllabus and mode", description: `The syllabus and exam mode for the ${term}.` };
  }
  if (/oppe/.test(t)) return { title: "OPPE and exams", description: "The link for each exam and OPPE, by subject." };
  if (/student data|looker|data studio/.test(t)) return { title: "Student Data (Looker Studio)", description: "Your scores and data for every subject, all in one place." };
  if (/score/.test(t)) return { title: "Score Checker", description: describe(link) };
  return { title: shortTitle(link.title), description: describe(link) };
}

/**
 * A plain line on what a link is, for links the portal lists without one
 * ("Score Checker"). Matched by what the link is, so it holds when the
 * link changes term. Links that come with their own line keep it.
 */
function describe(link: IitmLink): string {
  if (link.description) return link.description;
  const t = link.title.toLowerCase();
  if (/score/.test(t)) return "Your latest quiz and exam scores, as soon as they are released.";
  if (/syllabus/.test(t)) return "What each exam covers this term, and whether it is in person or online.";
  if (/hall ticket/.test(t)) return "Your hall ticket for each in-person exam.";
  if (/oppe/.test(t)) return "The link for each exam and OPPE, by subject.";
  if (/student data|looker|data studio/.test(t)) return "Your scores and records for every subject, in one report.";
  if (/student portal|dashboard/.test(t)) return "Your courses, announcements and progress.";
  if (/grievance/.test(t)) return "Raise a problem with the programme office.";
  if (/placement/.test(t)) return "Jobs and internships through the programme.";
  return "";
}

/** A student-life link's own icon, from what it is. */
function lifeIcon(title: string): LucideIcon {
  const t = title.toLowerCase();
  if (/showcase|workshop/.test(t)) return Ticket;
  if (/paradox|fest/.test(t)) return Sparkles;
  if (/house|societ|club/.test(t)) return Users;
  if (/youtube|video/.test(t)) return PlayCircle;
  if (/whatsapp|chat|group/.test(t)) return MessageCircle;
  if (/insider|blog|news/.test(t)) return Newspaper;
  if (/election|vote/.test(t)) return Vote;
  if (/activit/.test(t)) return CalendarCheck;
  return ArrowUpRight;
}

/** One link in a list: what it is and a line on why. The whole row is the link. */
function LinkRow({ link }: { link: IitmLink }) {
  return (
    <a
      href={link.url}
      {...external(link.url)}
      className="kz-focus group flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors duration-200 hover:bg-[#2343b8]/[0.06]"
    >
      <span className="min-w-0 flex-1">
        <span className="block font-semibold leading-snug text-[#1c130c] group-hover:text-[#2343b8]">{link.title}</span>
        {describe(link) && <span className="mt-0.5 block text-[0.85rem] leading-snug text-[#5e4a35]">{describe(link)}</span>}
      </span>
      <ArrowUpRight size={16} className="kz-whoosh mt-1 shrink-0 text-[#5e4a35]/60 group-hover:text-[#2343b8]" aria-hidden="true" />
    </a>
  );
}

/** A group of links in a card: its icon and name, then its links. */
function GroupCard({ title, links, fill = false }: { title: string; links: IitmLink[]; fill?: boolean }) {
  const Icon = ICONS[title] ?? ScrollText;
  const id = `g-${title.replace(/\s+/g, "-").toLowerCase()}`;
  return (
    <section aria-labelledby={id} className={`mb-4 break-inside-avoid rounded-[1.5rem] border border-[#1c130c]/10 bg-[#fffaf0] p-2 last:mb-0 md:mb-0 ${fill ? "h-full" : ""}`}>
      <h3 id={id} className="mb-1 flex items-center gap-2.5 border-b border-[#1c130c]/10 px-3 pb-3 pt-2">
        <span className="grid h-8 w-8 place-items-center rounded-xl bg-[#2343b8] text-[#f6b51e]">
          <Icon size={16} aria-hidden="true" />
        </span>
        <span className="kz-serif text-[1.25rem]">{title}</span>
      </h3>
      <ul>
        {links.map((l) => (
          <li key={l.url}>
            <LinkRow link={l} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** A section's title and its one line. */
function SectionHead({ id, title, line }: { id: string; title: string; line?: string }) {
  return (
    <div>
      <h2 id={id} className="kz-serif text-[1.7rem] leading-tight">
        {title}
      </h2>
      {line && <p className="mt-0.5 text-[0.95rem] text-[#5e4a35]">{line}</p>}
    </div>
  );
}

/**
 * The four links students open most, as separate cards: one per row on a
 * phone (a list that is easy to tap), two on a tablet, four across on a
 * laptop with the icon above the name. White with a cobalt icon; a card
 * fills with cobalt under the pointer. Short names; the card is the link.
 */
function MostUsed({ links }: { links: IitmLink[] }) {
  return (
    <section aria-labelledby="most-used" className="space-y-4">
      <SectionHead id="most-used" title="Used most" line="The pages students open every week: one tap each." />
      <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3 lg:grid-cols-4">
        {links.map((l) => {
          const Icon = ICONS[l.group] ?? ScrollText;
          const copy = cardCopy(l);
          return (
            <li key={l.url}>
              <a
                href={l.url}
                {...external(l.url)}
                title={l.title}
                aria-label={`${l.title} (opens a new tab)`}
                className="kz-focus group flex h-full items-center gap-3.5 rounded-2xl border border-[#2343b8]/15 bg-[#fffaf0] px-4 py-3.5 transition-[background-color,border-color,transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:border-[#2343b8] hover:bg-[#2343b8] hover:shadow-[0_18px_32px_-24px_rgba(35,67,184,0.9)] lg:min-h-[10rem] lg:flex-col lg:items-start lg:justify-between lg:p-5"
              >
                <span className="flex shrink-0 items-center lg:w-full lg:items-start lg:justify-between">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#2343b8] text-[#f6b51e] transition-colors duration-300 group-hover:bg-[#f6b51e] group-hover:text-[#1c130c]">
                    <Icon size={19} aria-hidden="true" />
                  </span>
                  <ArrowUpRight size={18} className="kz-whoosh hidden shrink-0 text-[#2343b8] transition-colors duration-300 group-hover:text-[#f6b51e] lg:block" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1 lg:flex-none">
                  <span className="kz-serif block text-[1.12rem] leading-tight text-[#1c130c] transition-colors duration-300 group-hover:text-[#f5e9cf] lg:text-[1.25rem]">
                    {copy.title}
                  </span>
                  {/* one line on what is there, two lines at most; never its address */}
                  {copy.description && (
                    <span className="mt-1 line-clamp-2 block text-[0.82rem] leading-snug text-[#5e4a35] transition-colors duration-300 first-letter:uppercase group-hover:text-[#f5e9cf]/80">
                      {copy.description}
                    </span>
                  )}
                </span>
                <ArrowUpRight size={18} className="kz-whoosh shrink-0 text-[#2343b8] transition-colors duration-300 group-hover:text-[#f6b51e] lg:hidden" aria-hidden="true" />
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Student life, as bright tiles: each link with its own icon, name and one line. */
function StudentLife({ links }: { links: IitmLink[] }) {
  const grounds = ["#c8102e", "#0f5e48", "#e2387a", "#9c5d14", "#2343b8"];
  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {links.map((l, i) => {
        const Icon = lifeIcon(l.title);
        return (
          <li key={l.url}>
            <a
              href={l.url}
              {...external(l.url)}
              className="kz-focus group relative flex h-full items-start gap-3.5 rounded-[1.5rem] border border-[#1c130c]/10 bg-[#fffaf0] p-4 transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-0.5 hover:border-[#1c130c]/20 hover:shadow-[0_16px_30px_-24px_rgba(28,19,12,0.55)] lg:flex-col lg:gap-4 lg:p-5"
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-[#f5e9cf]" style={{ background: grounds[i % grounds.length] }}>
                <Icon size={20} aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="kz-serif block pr-6 text-[1.2rem] leading-tight text-[#1c130c] lg:pr-0 lg:text-[1.15rem]">{l.title}</span>
                {l.description && <span className="mt-1 block text-[0.88rem] leading-snug text-[#5e4a35]">{l.description}</span>}
              </span>
              <ArrowUpRight size={17} className="kz-whoosh mt-1 shrink-0 text-[#5e4a35]/60 group-hover:text-[#1c130c] lg:absolute lg:right-5 lg:top-5 lg:mt-0" aria-hidden="true" />
            </a>
          </li>
        );
      })}
    </ul>
  );
}

/** Search, in the opener's right-hand side. */
function SearchBox({ q, setQ }: { q: string; setQ: (v: string) => void }) {
  return (
    <label className="relative block w-full md:w-[26rem]">
      <span className="sr-only">Search the official links</span>
      <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#5e4a35]" aria-hidden="true" />
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search: documents, societies, placements…"
        className="h-12 w-full rounded-full border border-[#1c130c]/15 bg-[#fffaf0] pl-11 pr-11 text-[0.95rem] outline-none transition-colors placeholder:text-[#5e4a35]/70 focus:border-[#2343b8]"
      />
      {q && (
        <button type="button" onClick={() => setQ("")} aria-label="Clear search" className="absolute right-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-[#5e4a35] hover:bg-[#1c130c]/5">
          <X size={16} aria-hidden="true" />
        </button>
      )}
    </label>
  );
}

/**
 * IITM corner: IIT Madras, for its BS students. Search sits in the opener.
 * Then the sections in the order they are needed, each link shown once
 * (the four used most are not repeated in their groups): the links used
 * most; exams, your account and the programme's rules; help and careers;
 * student life; IIT Madras's own YouTube channels. The academic calendar lives in the Study zone. A search
 * shows only the matching links.
 */
export default function IitmCorner() {
  const links = useIitmLinks();
  const [q, setQ] = useState("");

  const query = q.trim().toLowerCase();
  const matches = (l: IitmLink) => !query || `${l.title} ${l.description ?? ""} ${l.group}`.toLowerCase().includes(query);

  const key = useMemo(() => links.filter((l) => l.key && l.url).slice(0, 4), [links]);
  // Each link once: the most-used ones are not repeated in their groups (a search shows everything).
  const groups = groupLinks(links.filter(matches).filter((l) => query || !key.some((k) => k.url === l.url)));
  const total = groups.reduce((n, g) => n + g.links.length, 0);
  const group = (title: string) => groups.find((g) => g.title === title);
  const known = ["Your account", "Rules and guidelines", "Student life", "Help", "Careers", "Exams"];
  const account = group("Your account");
  const rules = group("Rules and guidelines");
  const life = group("Student life");
  const exams = group("Exams");
  // Help and careers, and any group the portal adds later.
  const support = groups.filter((g) => g.title === "Help" || g.title === "Careers" || !known.includes(g.title));

  return (
    <div className="kz-font relative min-h-screen bg-[#f5e9cf] text-[#1c130c] selection:bg-[#c8102e]/20">
      <KzHeader />
      <main className="relative">
        <PageHero
          ground="cobalt"
          title={["IITM corner"]}
          intro="IIT Madras for its BS students: your account and documents, the programme's rules, student life, help and careers."
          aside={<SearchBox q={q} setQ={setQ} />}
        />

        <div className="mx-auto max-w-[90rem] space-y-14 px-5 pb-24 pt-6 sm:px-8 md:px-12 md:pb-32">
          {query ? (
            // Searching: only the links that match, every group alike.
            total === 0 ? (
              <p className="text-[#5e4a35]">Nothing matches &ldquo;{q}&rdquo;. Try another word, or look on the official portal at study.iitm.ac.in.</p>
            ) : (
              <div className="columns-1 gap-4 md:columns-2 xl:columns-3">
                {groups.map((g) => (
                  <GroupCard key={g.title} title={g.title} links={g.links} />
                ))}
              </div>
            )
          ) : (
            <>
              {key.length > 0 && <MostUsed links={key} />}

              {/* Exams, your account and the programme's rules: three across on a laptop. */}
              {(exams || account || rules) && (
                <section id="exams-account" aria-labelledby="documents" className="space-y-4">
                  <SectionHead id="documents" title="Exams and your account" line="Exam pages, your portal, ID card and receipts, course planner, and the programme's rules." />
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {[exams, account, rules].filter(Boolean).map((g) => (
                      <GroupCard key={g!.title} title={g!.title} links={g!.links} fill />
                    ))}
                  </div>
                </section>
              )}

              {/* Who to ask, and the placement portal. */}
              {support.length > 0 && (
                <section id="help-careers-section" aria-labelledby="help-careers" className="space-y-4">
                  <SectionHead id="help-careers" title="Help and careers" line="Who to ask when something goes wrong, and the placement portal." />
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
                    {support.map((g) => (
                      <GroupCard key={g.title} title={g.title} links={g.links} fill />
                    ))}
                  </div>
                </section>
              )}

              {/* Student life */}
              {life && (
                <section id="student-life-section" aria-labelledby="student-life" className="space-y-4">
                  <SectionHead id="student-life" title="Student life" line="The fest, houses and societies, and where the programme shares what's going on." />
                  <StudentLife links={life.links} />
                </section>
              )}

              {/* IIT Madras's own YouTube channels */}
              <OfficialChannels />
            </>
          )}

          <ReportLink page="iitm" links={Array.from(new Map(links.filter((l) => l.url).map((l) => [l.url, { title: l.title, url: l.url }])).values())} />
        </div>
      </main>
      <KzFooter />
    </div>
  );
}

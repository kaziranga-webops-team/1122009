import { ArrowUpRight, CalendarCheck, MessageCircle, Newspaper, PlayCircle, Sparkles, Ticket, Users, Vote, type LucideIcon } from "lucide-react";
import type { IitmLink } from "@/lib/study/iitm";
import { describe, external } from "@/lib/study/iitmCopy";
import SectionHead from "./SectionHead";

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

/** The icons' colours, in turn, which set this section apart from the cobalt ones above. */
const GROUNDS = ["#c8102e", "#0f5e48", "#e2387a", "#9c5d14", "#2343b8"];

/** Student life outside the coursework: one card for each link, with its own icon and an arrow. */
export default function StudentLife({ links }: { links: IitmLink[] }) {
  return (
    <section aria-labelledby="student-life" className="space-y-5">
      <SectionHead id="student-life" title="Student life" line="The fest, houses and societies, and where the programme shares what&rsquo;s going on." />
      <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        {links.map((l, i) => {
          const Icon = lifeIcon(l.title);
          return (
            <li key={l.url}>
              <a
                href={l.url}
                {...external(l.url)}
                className="kz-focus group flex h-full items-center gap-4 rounded-[1.5rem] border border-[#1c130c]/10 bg-[#fffaf0] p-4 transition-[border-color,box-shadow] duration-300 hover:border-[#1c130c]/25 hover:shadow-[0_16px_30px_-22px_rgba(28,19,12,0.55)] lg:relative lg:flex-col lg:items-start lg:gap-5 lg:p-6"
              >
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-[#f5e9cf] lg:h-14 lg:w-14" style={{ background: GROUNDS[i % GROUNDS.length] }}>
                  <Icon size={24} strokeWidth={1.8} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="kz-serif block text-[1.2rem] leading-[1.15]">{l.title}</span>
                  {describe(l) && <span className="mt-1 block text-[0.93rem] leading-snug text-[#5e4a35]">{describe(l)}</span>}
                </span>
                <ArrowUpRight size={18} aria-hidden="true" className="kz-whoosh shrink-0 text-[#5e4a35]/80 group-hover:text-[#1c130c] lg:absolute lg:right-6 lg:top-6" />
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

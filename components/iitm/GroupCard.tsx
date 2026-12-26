import { ArrowUpRight, Briefcase, GraduationCap, LifeBuoy, PenLine, ScrollText, Sparkles, type LucideIcon } from "lucide-react";
import type { IitmLink } from "@/lib/study/iitm";
import { describe, external } from "@/lib/study/iitmCopy";

const ICONS: Record<string, LucideIcon> = {
  Exams: PenLine,
  "Your account": GraduationCap,
  "Account and careers": GraduationCap,
  Help: LifeBuoy,
  Careers: Briefcase,
  "Rules and guidelines": ScrollText,
  "Student life": Sparkles,
};

/** A kind of official page in one card: its icon and name, then its links, each row a link with its arrow. */
export default function GroupCard({ title, links }: { title: string; links: IitmLink[] }) {
  const Icon = ICONS[title] ?? ScrollText;
  const id = `g-${title.replace(/\s+/g, "-").toLowerCase()}`;
  return (
    <section aria-labelledby={id} className="overflow-hidden rounded-[1.5rem] border border-[#1c130c]/15 bg-[#fffaf0]">
      <h3 id={id} className="flex items-center gap-3.5 px-4 pb-3 pt-4 sm:px-6 sm:pt-5">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[10px] bg-[#2343b8] text-[#f5e9cf]">
          <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
        </span>
        <span className="kz-serif text-[1.4rem] leading-tight">{title}</span>
      </h3>
      <ul className="pb-2">
        {links.map((l) => (
          <li key={l.url} className="border-t border-[#1c130c]/10">
            <a href={l.url} {...external(l.url)} className="kz-focus group flex items-center gap-4 px-4 py-3 transition-colors duration-200 hover:bg-[#2343b8]/[0.07] sm:px-6">
              <span className="min-w-0 flex-1">
                <span className="block text-[1.02rem] font-semibold leading-snug transition-colors duration-200 group-hover:text-[#2343b8]">{l.title}</span>
                {describe(l) && <span className={`mt-0.5 block break-words text-[0.93rem] leading-snug text-[#5e4a35] ${describe(l).includes("@") ? "" : "first-letter:uppercase"}`}>{describe(l)}</span>}
              </span>
              <ArrowUpRight size={18} className="kz-whoosh shrink-0 text-[#2343b8]" aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

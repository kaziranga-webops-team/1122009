import { ArrowUpRight } from "lucide-react";
import type { IitmLink } from "@/lib/study/iitm";
import { cardCopy, external } from "@/lib/study/iitmCopy";
import { linkIcon } from "./linkIcon";
import SectionHead from "./SectionHead";

/**
 * The four links students open most: a row each on a phone, four across on a
 * laptop. White with a cobalt icon; under the pointer the cobalt softly
 * fades in over the whole card while the icon and arrow turn marigold.
 */
export default function UsedMost({ links }: { links: IitmLink[] }) {
  return (
    <section aria-labelledby="most-used" className="space-y-5">
      <SectionHead id="most-used" title="Used most" line="The pages students open every week." />
      <ul className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        {links.map((l) => {
          const Icon = linkIcon(l.title);
          const copy = cardCopy(l);
          return (
            <li key={l.url}>
              <a
                href={l.url}
                {...external(l.url)}
                title={l.title}
                aria-label={`${l.title} (opens a new tab)`}
                className="kz-focus group relative isolate flex h-full items-center gap-4 overflow-hidden rounded-[1.5rem] border border-[#2343b8]/30 bg-[#fffaf0] p-4 transition-[border-color] duration-700 ease-out hover:border-[#2343b8]/60 focus-visible:border-[#2343b8]/60 lg:min-h-[13.5rem] lg:flex-col lg:items-start lg:justify-between lg:p-6"
              >
                {/* the full cobalt, faded in slowly rather than switched on */}
                <span aria-hidden="true" className="absolute inset-0 -z-10 bg-[#2343b8] opacity-0 transition-opacity duration-700 ease-out group-hover:opacity-100 group-focus-visible:opacity-100" />
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[#2343b8] text-[#f5e9cf] transition-colors duration-700 ease-out group-hover:bg-[#f6b51e] group-hover:text-[#1c130c] group-focus-visible:bg-[#f6b51e] group-focus-visible:text-[#1c130c] lg:h-14 lg:w-14">
                  <Icon strokeWidth={1.7} aria-hidden="true" className="h-6 w-6 lg:h-7 lg:w-7" />
                </span>
                <span className="min-w-0 flex-1 transition-colors duration-700 ease-out group-hover:text-[#f5e9cf] group-focus-visible:text-[#f5e9cf] lg:flex-none">
                  <span className="kz-serif block text-[1.25rem] leading-[1.15] lg:text-[1.4rem]">{copy.title}</span>
                  {copy.description && <span className="mt-1 block text-[0.95rem] leading-snug opacity-85 first-letter:uppercase">{copy.description}</span>}
                </span>
                <ArrowUpRight size={20} aria-hidden="true" className="kz-whoosh shrink-0 text-[#2343b8] transition-colors duration-700 ease-out group-hover:text-[#f6b51e] group-focus-visible:text-[#f6b51e] lg:absolute lg:right-6 lg:top-6" />
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

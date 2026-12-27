import Link from "next/link";
import CommunityMotif from "@/components/communities/CommunityMotif";
import HeadFace from "@/components/communities/heads/HeadFace";
import type { Community } from "@/lib/communities/communities";
import type { CommunityHead } from "@/lib/communities/heads";

/**
 * One community and the people who run it, on its own colour: its emblem and
 * name on top, its drawing fading in from the corner, its heads below. The
 * whole card opens the community.
 */
export default function TeamCard({ c, heads }: { c: Community; heads: CommunityHead[] }) {
  const alone = heads.length === 1;
  return (
    <li className="relative flex flex-col justify-between gap-7 overflow-hidden rounded-[14px] p-5 sm:gap-9 sm:p-6" style={{ background: c.bg, color: c.ink }}>
      <div aria-hidden="true" className="absolute inset-0 [mask-image:linear-gradient(215deg,#000_5%,transparent_55%)]">
        <CommunityMotif slug={c.slug} className="opacity-[0.24]" />
      </div>
      <div className="relative flex items-start gap-3.5">
        <c.Icon aria-hidden="true" strokeWidth={1.5} className="mt-0.5 h-9 w-9 shrink-0 sm:h-10 sm:w-10" />
        <div className="min-w-0">
          <h2 className="kz-serif text-[1.45rem] leading-[1.1] sm:text-[1.7rem]">
            <Link href={`/communities/${c.slug}`} prefetch={false} className="after:absolute after:-inset-[100rem] after:z-[1] focus-visible:underline focus-visible:outline-none">
              {c.name}
            </Link>
          </h2>
          <p className="mt-1 text-[0.95rem] font-semibold leading-snug sm:text-[1rem]">{c.focus}</p>
        </div>
      </div>
      <ul className={`relative flex gap-3 sm:gap-4 ${heads.length === 2 ? "[&>li]:max-w-[8.5rem]" : ""}`}>
        {heads.map((h) => (
          <HeadFace key={h.name} c={c} name={h.name} role={h.coHead ? "Co-head" : "Head"} image={h.image} beside={alone} size="h-[5.5rem] w-[5.5rem] sm:h-[6.5rem] sm:w-[6.5rem]" />
        ))}
      </ul>
    </li>
  );
}

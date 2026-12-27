import HeadFace from "@/components/communities/heads/HeadFace";
import type { CommunityHead } from "@/lib/communities/heads";
import type { ShownCommunity } from "@/lib/portal/communityPages";

interface Shown {
  name: string;
  role: string;
  image?: string;
  note?: string;
  href?: string;
}

/**
 * Who runs the community: the council list first, then the people with the
 * Community head role in the portal, then the one head typed in the
 * community's own editor. Nobody yet: empty, and the page shows no cards.
 */
export function headsOf(c: ShownCommunity, heads: CommunityHead[]): Shown[] {
  const role = "Head";
  if (heads.length) return heads.map((h) => ({ name: h.name, role: h.coHead ? "Co-head" : role, image: h.image, note: h.tagline, href: h.profile }));
  if (c.heads?.length) return c.heads.map((h) => ({ name: h.name, role, image: h.photo, note: h.line }));
  if (c.headName) return [{ name: c.headName, role, image: c.headPhoto, note: c.headAbout, href: c.headLink }];
  return [];
}

/** The heads in the community's coloured title area, side by side; three fit across a phone. */
export default function TitleHeads({ c, people }: { c: ShownCommunity; people: Shown[] }) {
  const note = people.length === 1 ? people[0].note : "";
  return (
    <section aria-labelledby="heads-title">
      <h2 id="heads-title" className="sr-only">
        Who runs {c.name}
      </h2>
      <ul className="flex gap-3 sm:gap-4 [&>li]:max-w-[7rem] lg:[&>li]:w-[7rem] lg:[&>li]:flex-none">
        {people.map((p) => (
          <HeadFace key={p.name} c={c} name={p.name} role={p.role} image={p.image} href={p.href} size="h-16 w-16 md:h-[5.75rem] md:w-[5.75rem]" />
        ))}
      </ul>
      {note && <p className="mt-3 max-w-xs text-[0.95rem] leading-snug opacity-90">{note}</p>}
    </section>
  );
}

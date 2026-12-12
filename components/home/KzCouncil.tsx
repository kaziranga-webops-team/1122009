"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, User } from "lucide-react";
import { fetchCouncil, getCachedCouncil, toDirectImageUrl, type CouncilRow } from "@/lib/content/api";
import { currentCouncil, personSlug, tenureOf } from "@/lib/council/council";
import { AnimatePresence } from "framer-motion";
import CouncilProfileSheet, { type ProfileSeed } from "@/components/council/CouncilProfileSheet";
import { SectionHead } from "@/components/home/sections";

type Member = {
  id: string;
  name: string;
  role: string;
  tagline: string;
  phone: string;
  email: string;
  image: string;
};

/**
 * The homepage shows the three house-wide roles only. Regional coordinators
 * are a long list that belongs on /council, not in the middle of the home page.
 * Seats: 0 House Secretary, 1 Deputy Secretary, 2 Web Admin.
 */

/** The sheet spells it "Secratary" in places; both count. */
const rankOf = (role: string) => {
  const r = role.toLowerCase().replace(/secratary/g, "secretary");
  // "Deputy secretary" also contains "secretary": check the more specific roles first
  if (r.includes("deputy")) return 1;
  if (r.includes("web admin")) return 2;
  if (r.includes("house secretary") || r === "secretary") return 0;
  return -1;
};

function toMember(row: CouncilRow, i: number): Member {
  return {
    id: `council-${i}`,
    name: (row.Name || "").trim(),
    role: (row.Role || "").trim(),
    tagline: (row.Tagline || "").trim(),
    phone: (row.Phone || row["Phone "] || row[" Phone"] || "").trim(),
    email: (row.Email || row["Email "] || row[" Email"] || "").trim(),
    image: toDirectImageUrl(row["Image URL"] || "", 800),
  };
}


/**
 * A council member as a postage stamp: their poster, name and role. The
 * whole stamp opens their profile (contact details included) in a drawer.
 */
function FlipCard({ member, onOpen }: { member: Member; onOpen?: (m: Member) => void }) {
  const [broken, setBroken] = useState(false);
  const hasPhoto = Boolean(member.image) && !broken;
  const body = (
    <>
      {/* the poster whole, at its own shape: it carries its own lettering */}
      <span className="relative block overflow-hidden bg-[#1c130c]">
        {hasPhoto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={member.image} alt="" loading="lazy" className="block h-auto w-full transition-transform duration-700 group-hover:scale-105" onError={() => setBroken(true)} />
        ) : (
          <span className="grid aspect-[4/5] w-full place-items-center text-[#e3a936]">
            <User size={48} />
          </span>
        )}
      </span>
      <span className="block px-1 pb-0.5 pt-3 text-left text-[#1c130c]">
        <span className="kz-serif block truncate text-[1.3rem] leading-tight">{member.name}</span>
        <span className="mt-0.5 block truncate text-[0.88rem] font-semibold text-[#c8102e]">{member.role || "Council"}</span>
      </span>
    </>
  );
  const cls = "kz-focus kz-stamp group flex w-full flex-col transition-transform duration-300 hover:-translate-y-1 hover:rotate-[-1deg]";
  const style = { ["--stamp-bg" as string]: "#f5e9cf" } as React.CSSProperties;
  // On the home page the card opens the profile drawer in place; elsewhere it links to the council page.
  return onOpen ? (
    <button type="button" onClick={() => onOpen(member)} aria-label={`${member.name}, ${member.role || "Council"}: see profile`} className={cls} style={style}>
      {body}
    </button>
  ) : (
    <Link href={`/council?person=${personSlug(member.name)}`} aria-label={`${member.name}, ${member.role || "Council"}: see profile`} className={cls} style={style}>
      {body}
    </Link>
  );
}

export { FlipCard, toMember };
export type { Member };

/**
 * The three house-wide seats for the home page, from the current council. A
 * seat not filled in yet for this year is taken from the latest year that has
 * it, unless that person is already shown in another seat.
 */
function leaders(rows: CouncilRow[]): Member[] {
  const now = currentCouncil(rows).map(toMember);
  const all = [...rows].sort((a, b) => tenureOf(b).localeCompare(tenureOf(a))).map(toMember);
  const picked: Member[] = [];
  for (const seat of [0, 1, 2]) {
    const m = now.find((x) => x.name && rankOf(x.role) === seat) ?? all.find((x) => x.name && rankOf(x.role) === seat && !picked.some((p) => p.name === x.name) && !now.some((p) => p.name === x.name));
    if (m && !picked.some((p) => p.name === m.name)) {
      // no poster this year: use their latest one from an earlier year
      const poster = m.image || all.find((x) => x.name === m.name && x.image)?.image || "";
      picked.push({ ...m, image: poster });
    }
  }
  return picked;
}

export default function KzCouncil() {
  const [shown, setShown] = useState<Member[]>(() => leaders(getCachedCouncil() || []));
  const [seed, setSeed] = useState<ProfileSeed | null>(null);
  const open = (m: Member) =>
    setSeed({ slug: personSlug(m.name), name: m.name, role: m.role, image: m.image, tagline: m.tagline, tier: "leadership", phone: m.phone, email: m.email });

  useEffect(() => {
    let alive = true;
    fetchCouncil()
      .then((rows) => {
        if (alive) setShown(leaders(rows));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  return (
    <section id="council" className="kz-font kz-jaali relative isolate overflow-hidden bg-[#0a3b2f] text-[#f5e9cf]">
      <SectionHead
        dark
        title={["Meet the people", "behind the house"]}
        intro="The students who lead the house. Tap a card to see their profile and how to reach them."
      />

      {shown.length > 0 && (
        // podium order: the Secretary in the middle and raised, the other two either side
        <ul className="mx-auto flex max-w-[64rem] flex-col items-center gap-10 px-5 sm:flex-row sm:items-start sm:justify-center sm:gap-6 sm:px-8 md:px-12">
          {shown.map((m) => {
            const seat = rankOf(m.role);
            return (
              <li
                key={m.id}
                className={`w-full max-w-[18rem] ${seat === 0 ? "sm:order-2 sm:max-w-[20rem]" : seat === 1 ? "sm:order-1 sm:mt-16" : "sm:order-3 sm:mt-16"}`}
              >
                <FlipCard member={m} onOpen={open} />
              </li>
            );
          })}
        </ul>
      )}

      <div className="flex justify-center px-5 pb-20 pt-14 md:pb-28">
        <Link href="/council" className="kz-btn kz-focus bg-[#f6b51e] text-[#1c130c]">
          Meet the whole council <ArrowRight size={18} />
        </Link>
      </div>
      <AnimatePresence>{seed && <CouncilProfileSheet seed={seed} onClose={() => setSeed(null)} />}</AnimatePresence>
    </section>
  );
}

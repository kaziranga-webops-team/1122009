"use client";

import { useState } from "react";
import Link from "next/link";
import { User } from "lucide-react";
import { personSlug } from "@/lib/council/council";
import type { Member } from "@/components/home/council/members";

/**
 * A council member as a postage stamp: their poster, name and role. The
 * whole stamp opens their profile (contact details included) in a drawer.
 */
export function FlipCard({ member, onOpen }: { member: Member; onOpen?: (m: Member) => void }) {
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
  const cls = "kz-focus kz-stamp group flex w-full flex-col transition-transform duration-300 hover:-translate-y-1";
  const style = { ["--stamp-bg" as string]: "#f5e9cf" } as React.CSSProperties;
  const label = `${member.name}, ${member.role || "Council"}: see profile`;
  // On the home page the card opens the profile drawer in place; elsewhere it links to the council page.
  return onOpen ? (
    <button type="button" onClick={() => onOpen(member)} aria-label={label} className={cls} style={style}>
      {body}
    </button>
  ) : (
    <Link href={`/council?person=${personSlug(member.name)}`} aria-label={label} className={cls} style={style}>
      {body}
    </Link>
  );
}

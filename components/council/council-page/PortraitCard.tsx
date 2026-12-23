"use client";

import { ArrowUpRight } from "lucide-react";
import OpenButton from "@/components/council/council-page/OpenButton";
import PastTerm from "@/components/council/council-page/PastTerm";
import Poster from "@/components/council/council-page/Poster";
import type { Person } from "@/components/council/council-page/types";

/**
 * The upper council, team heads and team members: the poster is the card, and
 * the name stands under it straight on the section's colour, with no box. The
 * arrow says a card opens; with `opens` off it is only a photo (the teams, who
 * have no contacts to show). `size` "lg" is the Secretary's.
 */
export default function PortraitCard({ p, role = p.role, size = "md", eager = false, opens = true }: { p: Person; role?: string; size?: "sm" | "md" | "lg"; eager?: boolean; opens?: boolean }) {
  const name = { sm: "text-[1.05rem] sm:text-[1.25rem]", md: "text-[1.45rem] lg:text-[1.6rem]", lg: "text-[1.45rem] lg:text-[2rem]" }[size];
  const words = p.name.trim().split(/\s+/);
  return (
    <div className={`group relative ${opens ? "cursor-pointer" : ""}`}>
      <div data-film={p.id} className={`relative aspect-[4/5] overflow-hidden bg-[#1c130c] shadow-[0_26px_44px_-20px_rgba(20,4,8,0.75)] ${size === "sm" ? "rounded-[10px]" : "rounded-[14px]"}`}>
        <Poster p={p} sizeText="text-[5rem]" eager={eager} />
      </div>
      <h3 className={`kz-serif mt-3.5 leading-[1.12] ${name}`}>
        {opens ? (
          <OpenButton p={p}>
            {/* The arrow never drops to a line of its own. */}
            {words.slice(0, -1).join(" ")}{" "}
            <span className="whitespace-nowrap">
              {words[words.length - 1]}
              <ArrowUpRight aria-hidden size={20} strokeWidth={2.4} className="ml-1.5 inline-block align-[-0.1em] text-[#f6b51e] transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </span>
          </OpenButton>
        ) : (
          p.name
        )}
      </h3>
      <p className={`mt-1 font-semibold leading-snug ${size === "sm" ? "text-[0.88rem]" : "text-[1rem]"}`}>{role}</p>
      <PastTerm p={p} className="mt-0.5 opacity-90" />
    </div>
  );
}

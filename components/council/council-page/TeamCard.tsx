"use client";

import type { CSSProperties } from "react";
import type { TEAM_INKS } from "@/components/council/council-page/constants";
import HoverCue from "@/components/council/council-page/HoverCue";
import OpenButton from "@/components/council/council-page/OpenButton";
import Poster from "@/components/council/council-page/Poster";
import type { Person } from "@/components/council/council-page/types";

/** A team member: a small portrait printed on the team's colour. */
export default function TeamCard({ p, inks }: { p: Person; inks: (typeof TEAM_INKS)[number] }) {
  return (
    <li
      className="kz-halftone group relative flex cursor-pointer flex-col p-2.5 transition-transform duration-300 hover:-translate-y-1 sm:p-3"
      style={{ background: inks.bg, color: inks.ink, ["--dot" as string]: "rgba(0,0,0,0.12)" } as CSSProperties}
    >
      <div className="relative overflow-hidden">
        <Poster p={p} rounded="" className="transition-transform duration-700 group-hover:scale-[1.03]" />
        <HoverCue />
      </div>
      <h3 className="kz-serif mt-3 text-[1.08rem] leading-tight sm:text-[1.2rem]">
        <OpenButton p={p} />
      </h3>
      <p className="mt-0.5 truncate text-[0.85rem] font-semibold" style={{ color: inks.label }}>
        {p.role}
      </p>
    </li>
  );
}

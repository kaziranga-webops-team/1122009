"use client";

import type { CSSProperties } from "react";
import CommunityPatch from "@/components/communities/CommunityPatch";
import CommunityMotif from "@/components/communities/CommunityMotif";
import HeadPortrait from "@/components/communities/heads/HeadPortrait";
import HoverCue from "@/components/council/council-page/HoverCue";
import OpenButton from "@/components/council/council-page/OpenButton";
import Poster from "@/components/council/council-page/Poster";
import type { Person } from "@/components/council/council-page/types";
import { headTitle, isCoHead } from "@/lib/communities/heads";

/** A community head: printed in their community's colours, over its drawing, its patch on the photo. */
export default function HeadCard({ p }: { p: Person }) {
  const c = p.community;
  const bg = c?.bg ?? "#1c130c";
  const ink = c?.ink ?? "#f5e9cf";
  return (
    <li
      className="group relative flex cursor-pointer flex-col overflow-hidden p-3 transition-transform duration-300 hover:-translate-y-1 sm:p-4"
      style={{ background: bg, color: ink } as CSSProperties}
    >
      {c && <CommunityMotif slug={c.slug} className="opacity-[0.14]" />}
      <div className="relative">
        <div className="relative overflow-hidden">
          {c && !p.image ? (
            <HeadPortrait name={p.name} c={c} sizes="300px" />
          ) : (
            <Poster p={p} rounded="" className="transition-transform duration-700 group-hover:scale-[1.03]" />
          )}
          <HoverCue />
        </div>
        {c && <CommunityPatch c={c} size={52} className="absolute -bottom-4 -right-2 ring-4 ring-[#fffaf0]" />}
      </div>
      <h3 className="kz-serif relative mt-5 text-[1.25rem] leading-tight sm:text-[1.4rem]">
        <OpenButton p={p} />
      </h3>
      <p className="relative mt-1 text-[0.88rem] font-semibold opacity-90">{c ? headTitle(c, isCoHead(p.role)) : p.role}</p>
    </li>
  );
}

"use client";

import type { CSSProperties } from "react";
import { REGION_FRAMES } from "@/components/council/council-page/constants";
import { REGION_THEMES, regionImage } from "@/components/portal/home/RegionArt";
import HoverCue from "@/components/council/council-page/HoverCue";
import OpenButton from "@/components/council/council-page/OpenButton";
import Poster from "@/components/council/council-page/Poster";
import type { Person } from "@/components/council/council-page/types";

/**
 * Lower council: a postcard from their city. The portrait with a perforated
 * stamp edge, the city's poster as a round postmark on its corner.
 */
export default function RegionCard({ p }: { p: Person }) {
  const region = p.region;
  const theme = region ? REGION_THEMES[region] : null;
  const city = region ?? p.role.replace(/^rc\s+/i, "");
  return (
    <li className="group relative flex cursor-pointer flex-col bg-[#fffaf0] p-3 shadow-[0_14px_28px_-18px_rgba(28,19,12,0.55)] transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-[0_26px_40px_-22px_rgba(28,19,12,0.6)]">
      <div className="relative">
        <div className="kz-stamp" style={{ ["--stamp-bg" as string]: region ? REGION_FRAMES[region] : "#f6b51e" } as CSSProperties}>
          <div data-film={p.id} className="relative overflow-hidden">
            <Poster p={p} sizeText="text-[5rem]" rounded="" className="transition-transform duration-700 group-hover:scale-[1.03]" />
            <HoverCue />
          </div>
        </div>
        {region && (
          <span
            className="absolute -bottom-10 right-2 h-[5.25rem] w-[5.25rem] overflow-hidden rounded-full border-[5px] border-[#fffaf0] shadow-[0_10px_20px_-10px_rgba(28,19,12,0.7)] sm:h-24 sm:w-24"
            style={{ background: theme?.sky }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={regionImage(region, 640)} alt="" loading="lazy" className="h-full w-full scale-[1.35] object-cover" style={{ objectPosition: theme?.focus }} />
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col px-1.5 pb-1 pt-4">
        <h3 className="kz-serif pr-20 text-[1.35rem] leading-tight sm:text-[1.45rem]">
          <OpenButton p={p} />
        </h3>
        <p className="mt-1 pr-16 text-[0.92rem] font-semibold text-[#c8102e]">Regional coordinator, {city}</p>
        {theme && <p className="mt-auto pt-2 text-[0.82rem] text-[#5e4a35]/80">{theme.landmark}</p>}
      </div>
    </li>
  );
}

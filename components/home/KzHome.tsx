"use client";

import KzHeader from "@/components/kz/header/KzHeader";
import KzFooter from "@/components/kz/KzFooter";
import KzEvents from "@/components/home/lately/KzEvents";
import KzCouncil from "@/components/home/KzCouncil";
import type { Item } from "@/components/home/lately/feed";
import type { Person } from "@/components/council/council-page/types";
import KzCommunities from "@/components/home/KzCommunities";
import { ChapterRail } from "@/components/home/story/ChapterRail";
import { ComeHome } from "@/components/home/story/ComeHome";
import { Gatherings } from "@/components/home/story/Gatherings";
import { PosterHero } from "@/components/home/story/PosterHero";
import { PosterWall } from "@/components/home/story/PosterWall";
import { TheLand } from "@/components/home/story/TheLand";
import { ThreeSteps } from "@/components/home/story/three-steps/ThreeSteps";
import type { SiteImages } from "@/lib/content/siteImages";

/**
 * The homepage, told as a story for someone arriving for the first time:
 * the poster that says where we are, the floodplain we're named for, what
 * the house does, the three steps in, its communities and events, the
 * people who run it, and the way home.
 *
 * Everything on it comes with the page (app/page.tsx), so nothing pops in or
 * moves the rest about while it loads.
 */
export default function KzHome({ images, hidden, lately, leaders }: { images: SiteImages; /** Sections switched off in the portal (Website → Sections). */ hidden: string[]; lately: Item[]; leaders: Person[] }) {
  const on = (name: string) => !hidden.includes(`Home · ${name}`);
  return (
    <div className="kz-font kz-paper min-h-screen bg-[#f5e9cf] selection:bg-[#e2387a]/30 selection:text-[#1c130c]">
      <KzHeader ground="color" />
      <ChapterRail />
      <main>
        <PosterHero />
        {on("Named for a floodplain") && <TheLand images={images} />}
        {on("What the house does") && <Gatherings images={images} />}
        {on("Three steps into the house") && <ThreeSteps />}
        {on("Poster wall") && <PosterWall images={images} />}
        {on("Communities") && <KzCommunities />}
        {on("Lately in the house") && <KzEvents items={lately} />}
        {on("Council") && <KzCouncil leaders={leaders} />}
        {on("Join the house") && <ComeHome images={images} />}
      </main>
      <KzFooter ask under="#1c130c" />
    </div>
  );
}

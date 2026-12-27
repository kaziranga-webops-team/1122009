"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import KzFooter from "@/components/kz/KzFooter";
import PageHero from "@/components/kz/PageHero";
import KzHeader from "@/components/kz/header/KzHeader";
import TeamCard from "@/components/communities/heads/TeamCard";
import { COMMUNITIES } from "@/lib/communities/communities";
import type { CommunityHead } from "@/lib/communities/heads";

/** Every community head on one page: a card for each community, with the people who run it. A card opens that community. */
export default function HeadsPage({ heads }: { heads: CommunityHead[] }) {
  const teams = COMMUNITIES.map((c) => ({ c, heads: heads.filter((h) => h.slug === c.slug) })).filter((t) => t.heads.length);
  return (
    <div className="kz-font kz-paper min-h-screen bg-[#f5e9cf] text-[#1c130c] selection:bg-[#c8102e]/20">
      <KzHeader />
      <main>
        <PageHero
          ground="forest"
          title={["Community heads"]}
          intro="The students who run the house's communities. Open any card to see what they do."
          aside={
            <Link href="/communities" className="kz-focus inline-flex min-h-11 items-center gap-2 text-[0.98rem] font-semibold underline decoration-2 underline-offset-4 hover:no-underline">
              <ArrowLeft size={17} aria-hidden="true" /> All communities
            </Link>
          }
        />
        <section aria-label="Community heads" className="mx-auto max-w-[90rem] px-5 pb-24 pt-7 sm:px-8 md:px-12 md:pb-32">
          {teams.length ? (
            <ul className="grid gap-3 sm:gap-5 md:grid-cols-2 xl:grid-cols-3">
              {teams.map((t) => (
                <TeamCard key={t.c.slug} c={t.c} heads={t.heads} />
              ))}
            </ul>
          ) : (
            <p className="text-[1.05rem] text-[#4a3a29]">This year&rsquo;s community heads will be here soon.</p>
          )}
        </section>
      </main>
      <KzFooter />
    </div>
  );
}

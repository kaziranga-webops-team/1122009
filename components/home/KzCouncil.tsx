"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence } from "framer-motion";
import { ArrowRight } from "lucide-react";
import CouncilProfileSheet, { type ProfileSeed } from "@/components/council/CouncilProfileSheet";
import LeadershipPodium from "@/components/council/council-page/LeadershipPodium";
import { OpenProfile } from "@/components/council/council-page/OpenButton";
import type { Person } from "@/components/council/council-page/types";
import { SectionHead } from "@/components/home/sections";
import { personSlug } from "@/lib/council/council";

/**
 * The three people who lead the house, set just as they are at the top of the
 * council page: the Secretary largest in the middle, a swipe row on phones.
 * Everyone else is on /council.
 */
export default function KzCouncil({ leaders }: { leaders: Person[] }) {
  const [seed, setSeed] = useState<ProfileSeed | null>(null);
  const open = (p: Person) => setSeed({ slug: personSlug(p.name), name: p.name, role: p.role, image: p.image, tagline: p.tagline, tier: "leadership", phone: p.phone, email: p.email });

  return (
    <section id="council" className="kz-font kz-jaali relative isolate overflow-hidden bg-[#0a3b2f] pb-16 text-[#f5e9cf] md:pb-24">
      <SectionHead
        dark
        title={["Meet the people", "behind the house"]}
        intro="The students who lead the house. Tap a card to see their profile and how to reach them."
      />
      <div className="mx-auto max-w-[90rem] px-5 sm:px-8 md:px-12">
        <OpenProfile.Provider value={open}>
          <div className="mx-auto max-w-[66rem]">
            <LeadershipPodium people={leaders} eager={false} />
          </div>
        </OpenProfile.Provider>
        <div className="mt-9 flex justify-center md:mt-12">
          <Link href="/council" className="kz-btn kz-focus group bg-[#f6b51e] text-[#1c130c]">
            Meet the whole council <ArrowRight size={18} className="transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </div>
      </div>
      <AnimatePresence>{seed && <CouncilProfileSheet seed={seed} onClose={() => setSeed(null)} />}</AnimatePresence>
    </section>
  );
}

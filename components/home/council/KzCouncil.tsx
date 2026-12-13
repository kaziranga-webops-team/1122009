"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AnimatePresence } from "framer-motion";
import { fetchCouncil, getCachedCouncil } from "@/lib/content/api";
import { personSlug } from "@/lib/council/council";
import CouncilProfileSheet, { type ProfileSeed } from "@/components/council/CouncilProfileSheet";
import { SectionHead } from "@/components/home/sections";
import { FlipCard } from "@/components/home/council/FlipCard";
import { CouncilCarousel } from "@/components/home/council/CouncilCarousel";
import { homeCouncil, type Member } from "@/components/home/council/members";

/**
 * The three people who lead the house, on a looping carousel that always
 * opens on the House Secretary. One card at a time keeps the page short on
 * phones, where three posters used to stack into a long column. Everyone
 * else is on /council.
 */
export default function KzCouncil() {
  const [shown, setShown] = useState<Member[]>(() => homeCouncil(getCachedCouncil() || []));
  const [seed, setSeed] = useState<ProfileSeed | null>(null);
  const open = (m: Member) =>
    setSeed({ slug: personSlug(m.name), name: m.name, role: m.role, image: m.image, tagline: m.tagline, tier: "leadership", phone: m.phone, email: m.email });

  useEffect(() => {
    let alive = true;
    fetchCouncil()
      .then((rows) => {
        if (alive) setShown(homeCouncil(rows));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const whole = (
    <Link href="/council" className="kz-btn kz-focus bg-[#f6b51e] text-[#1c130c]">
      Meet the whole council <ArrowRight size={18} />
    </Link>
  );

  return (
    <section id="council" className="kz-font kz-jaali relative isolate overflow-hidden bg-[#0a3b2f] pb-20 text-[#f5e9cf] md:pb-28">
      <SectionHead
        dark
        title={["Meet the people", "behind the house"]}
        intro="The students who lead the house. Tap a card to see their profile and how to reach them."
      />

      {shown.length > 0 ? (
        <CouncilCarousel
          label="The house council"
          count={shown.length}
          name={(i) => `${shown[i].name}, ${shown[i].role || "Council"}`}
          onOpen={(i) => open(shown[i])}
          render={(i, centre) => <FlipCard member={shown[i]} onOpen={centre ? open : undefined} />}
          after={whole}
        />
      ) : (
        <div className="mx-auto max-w-[90rem] px-5 sm:px-8 md:px-12">{whole}</div>
      )}

      <AnimatePresence>{seed && <CouncilProfileSheet seed={seed} onClose={() => setSeed(null)} />}</AnimatePresence>
    </section>
  );
}

"use client";

import Link from "next/link";
import { preload } from "react-dom";
import { ArrowRight } from "lucide-react";
import { JOIN_URL } from "@/components/kz/header/constants";
import HeroPostcard from "@/components/home/HeroPostcard";
import { Gamosa } from "@/components/kz/Motifs";
import { useContent } from "@/lib/content/useContent";
import Greeting from "@/components/home/story/Greeting";

const DEFAULT_SUBTITLE =
  "A student house of the IIT Madras BS degree — 5,000+ members meeting up, learning and building things together, from every corner of India.";

/* ═══ I. Arrival — the poster ═══════════════════════════════════════ */

export function PosterHero() {
  preload("/images/hero/kaziranga-day-1200.webp", { as: "image", fetchPriority: "high" });
  const { data: content } = useContent();
  const subtitle = content?.hero?.subtitle || DEFAULT_SUBTITLE;

  return (
    <section id="top" className="kz-font kz-cloth relative overflow-hidden bg-[#c8102e] pt-[var(--kz-header-h)] text-[#f5e9cf]">
      <div className="relative mx-auto grid max-w-[90rem] gap-10 px-5 pb-16 pt-10 sm:px-8 md:px-12 lg:grid-cols-[1.02fr_1fr] lg:items-center lg:pb-24 lg:pt-14">
        {/* ── the words ── */}
        <div className="relative z-10">
          <h1 className="kz-display leading-[0.86]">
            <span className="kz-enter kz-offset block text-[clamp(4rem,10vw,9.5rem)] text-[#f6b51e]" style={{ ["--offset" as string]: "#1c130c" }}>
              Kaziranga
            </span>
            <span className="kz-enter block text-[clamp(3rem,7.4vw,6.8rem)] text-[#f5e9cf]" style={{ ["--delay" as string]: "0.08s" }}>
              House
            </span>
          </h1>
          <Greeting />
          <p className="kz-lead mt-7 max-w-[34rem] text-[#f5e9cf]/90">{subtitle}</p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a href={JOIN_URL} target="_blank" rel="noopener noreferrer" className="kz-btn kz-focus group bg-[#f6b51e] text-[#1c130c] hover:brightness-105">
              Join the house <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" />
            </a>
            <Link href="#land" className="kz-btn kz-btn--outline kz-focus text-[#f5e9cf]">
              Our story
            </Link>
          </div>
        </div>

        {/* ── the picture: a postcard from the house ── */}
        <HeroPostcard />
      </div>
      <Gamosa />
    </section>
  );
}

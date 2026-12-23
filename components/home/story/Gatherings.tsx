"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { ChapterTitle } from "@/components/kz/Motifs";
import type { SiteImages } from "@/lib/content/siteImages";
import { cdnImage } from "@/lib/content/api";
import { SOFT } from "@/components/home/story/constants";

/* ═══ IV. What the house does — film hoardings ══════════════════════ */

const DOORS: { slot: string; title: string; line: string; href: string; ground: string; ink: string; offset: string; texture: string }[] = [
  { slot: "Home · What the house does · Meetups", title: "Meetups", line: "In-person meetups in cities across India, and the photos to remember them by.", href: "/meetups", ground: "#c8102e", ink: "#f5e9cf", offset: "#1c130c", texture: "kz-cloth" },
  { slot: "Home · What the house does · Events", title: "Events", line: "Guest sessions, Community Day, Aarohan and Curiosity Hour — live and recorded.", href: "/events", ground: "#2343b8", ink: "#f6b51e", offset: "#e2387a", texture: "kz-halftone" },
  { slot: "Home · What the house does · Study Zone", title: "Study Zone", line: "Notes, revision sessions, course channels and a GPA calculator for the IIT Madras BS degree.", href: "/study", ground: "#f6b51e", ink: "#1c130c", offset: "#e2387a", texture: "kz-halftone" },
  { slot: "Home · What the house does · Kaziranga Tak", title: "Kaziranga Tak", line: "Short videos and stories about what's happening in the house.", href: "/tak", ground: "#0f5e48", ink: "#f5e9cf", offset: "#c8102e", texture: "kz-cloth" },
];

export function Gatherings({ images }: { images: SiteImages }) {
  const reduce = useReducedMotion();
  // The uploaded picture (Website → Site images); a plain frame without one.
  const art = (d: (typeof DOORS)[number]) =>
    images[d.slot] ? (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={cdnImage(images[d.slot].url, 600)} alt="" loading="lazy" className="aspect-square w-full object-cover" />
    ) : (
      <span aria-hidden="true" className="block aspect-square w-full bg-black/10" />
    );
  return (
    <section id="doors" className="kz-font relative scroll-mt-[var(--kz-header-h)] bg-[#ebd9b2] pb-16 pt-16 text-[#1c130c] md:pb-28 md:pt-24">
      <div className="mx-auto max-w-[90rem] px-5 sm:px-8 md:px-12">
        <ChapterTitle>What the house does</ChapterTitle>

        <ul className="mt-10 grid grid-cols-1 gap-3 sm:mt-12 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
          {DOORS.map((d, i) => (
            <motion.li
              key={d.title}
              className="@container"
              initial={reduce ? false : { opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.7, delay: i * 0.08, ease: SOFT }}
            >
              {/* Phones: a row with a small picture. Wider screens: the full hoarding. */}
              <Link
                href={d.href}
                className={`kz-focus relative flex items-center gap-4 overflow-hidden p-3 pr-4 shadow-[0_18px_30px_-24px_rgba(28,19,12,0.8)] sm:hidden ${d.texture}`}
                style={{ background: d.ground, color: d.ink, ["--dot" as string]: "rgba(0,0,0,0.18)" }}
              >
                <span className="kz-cutout w-[4.5rem] shrink-0 rotate-[3deg] p-1">{art(d)}</span>
                <span className="min-w-0 flex-1">
                  <span className="kz-display kz-offset block text-[1.45rem] leading-[1.05]" style={{ ["--offset" as string]: d.offset }}>
                    {d.title}
                  </span>
                  <span className="mt-1.5 block text-[0.85rem] leading-snug opacity-90">{d.line}</span>
                </span>
                <ArrowUpRight size={20} className="shrink-0" aria-hidden="true" />
              </Link>
              <Link
                href={d.href}
                className={`kz-focus group relative hidden h-full flex-col overflow-hidden px-5 pb-6 pt-5 shadow-[0_26px_40px_-28px_rgba(28,19,12,0.8)] transition-transform duration-500 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-2 hover:rotate-[-1deg] sm:flex ${d.texture}`}
                style={{ background: d.ground, color: d.ink, ["--dot" as string]: "rgba(0,0,0,0.18)" }}
              >
                <ArrowUpRight size={22} aria-hidden="true" className="shrink-0 self-end transition-transform duration-500 group-hover:rotate-45" />
                {/* The picture takes its own space, so the words can never climb onto it. */}
                <figure className="kz-cutout mx-auto mt-1 w-[62%] rotate-[4deg] transition-transform duration-500 group-hover:rotate-[-2deg] group-hover:scale-105">
                  {art(d)}
                </figure>
                <span className="mt-9 block">
                  {/* Sized by the card, not the window: the longest name stays on one line. */}
                  <h3 className="kz-display kz-offset whitespace-nowrap text-[clamp(1.4rem,11cqw,2.7rem)] leading-none" style={{ ["--offset" as string]: d.offset }}>
                    {d.title}
                  </h3>
                  <p className="mt-3 text-[0.95rem] leading-snug opacity-90">{d.line}</p>
                </span>
              </Link>
            </motion.li>
          ))}
        </ul>
      </div>
    </section>
  );
}

"use client";

import { useRef } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import Photo from "@/components/kaziranga/Photo";
import { ChapterTitle } from "@/components/kz/Motifs";
import RailArrows from "@/components/kz/RailArrows";
import type { SiteImages } from "@/lib/content/siteImages";
import { cdnImage } from "@/lib/content/api";
import { PHOTOS } from "@/lib/kaziranga/photos";

/* ═══ II. The land ══════════════════════════════════════════════════ */

const STATEMENT =
  "We are a student community drawing inspiration from the resilience, diversity and strength of Kaziranga National Park. Rooted together, rising together.";

function FillWord({ word, progress, range }: { word: string; progress: MotionValue<number>; range: [number, number] }) {
  const opacity = useTransform(progress, range, [0.2, 1]);
  return <motion.span style={{ opacity }}>{word} </motion.span>;
}

/**
 * `tilt`: how each poster hangs, in degrees. `zoom` brings a
 * picture in past its own edge: the stamp is drawn on black, which no other
 * poster has, so the frame starts at its cream border instead.
 */
const VALUES: { slot: string; title: string; text: string; ground: string; tilt: number; zoom?: { scale: string; translate: string } }[] = [
  { slot: "Home · About · A vibrant community", title: "A vibrant community", text: "Students from every corner of India, in one house, looking out for each other online and off.", ground: "#c8102e", tilt: -2 },
  { slot: "Home · About · Social gatherings", title: "Social gatherings", text: "Meetups in cities across India, so the people from your group chats become people you have met.", ground: "#2343b8", tilt: 1.5 },
  { slot: "Home · About · Competitions", title: "Competitions", text: "Aarohan's cultural, technical and e-sports events, where the house competes as one team.", ground: "#f6b51e", tilt: -1 },
  { slot: "Home · About · Personal growth", title: "Personal growth", text: "Guest sessions, revision sessions and the chance to lead a team or run an event.", ground: "#0f5e48", tilt: 2, zoom: { scale: "1.155 1.124", translate: "0 0.45%" } },
];

/**
 * The house's about section: the place it is named after with a real photo of
 * it (both lead to /kaziranga), what the house takes from it, and what members
 * get. Phones swipe through the four posters; wider screens show them in a row.
 */
export function TheLand({ images }: { images: SiteImages }) {
  const textRef = useRef<HTMLParagraphElement>(null);
  const rail = useRef<HTMLUListElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress: fill } = useScroll({ target: textRef, offset: ["start 0.85", "end 0.5"] });
  const words = STATEMENT.split(" ");

  return (
    <section id="land" className="kz-font relative scroll-mt-[var(--kz-header-h)] overflow-hidden bg-[#f5e9cf] pb-16 pt-16 text-[#1c130c] md:pb-28 md:pt-24">
      <div className="mx-auto max-w-[90rem] px-5 sm:px-8 md:px-12">
        <div className="grid items-center gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.25fr]">
          <div>
            <ChapterTitle>Named for a floodplain</ChapterTitle>
            <p className="kz-lead mt-6 max-w-xl text-[#4a3a29]">
              Kaziranga National Park lies on the south bank of the Brahmaputra in Assam. It has been a UNESCO World Heritage Site since 1985, and it is home to
              about two-thirds of the world&apos;s greater one-horned rhinos. The river floods it every monsoon, and every year it comes back greener.
            </p>
            <Link href="/kaziranga" className="kz-btn kz-btn--forest kz-focus group mt-8">
              Explore Kaziranga
              <ArrowRight size={16} aria-hidden className="transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </div>
          <Photo photo={PHOTOS.flood} href="/kaziranga" sizes="(min-width: 1024px) 52vw, 92vw" crop="aspect-[4/3] object-[14%_60%] sm:aspect-[3/2]" />
        </div>

        <p ref={textRef} className="kz-serif mt-16 max-w-[68rem] text-[clamp(1.8rem,4vw,3.6rem)] leading-[1.12] text-[#0f5e48] md:mt-24">
          {reduce
            ? STATEMENT
            : words.map((w, i) => <FillWord key={i} word={w} progress={fill} range={[i / words.length, (i + 1) / words.length]} />)}
        </p>

        <ul
          ref={rail}
          className="no-scrollbar -mx-5 mt-10 flex snap-x snap-mandatory scroll-px-8 gap-9 overflow-x-auto overscroll-x-contain px-8 pb-6 pt-5 sm:mx-0 sm:mt-14 sm:grid sm:grid-cols-2 sm:gap-x-10 sm:gap-y-14 sm:overflow-visible sm:p-0 md:mt-20 lg:grid-cols-4"
        >
          {VALUES.map((v) => (
            <li key={v.title} className="w-[66vw] max-w-[18rem] shrink-0 snap-start sm:w-auto sm:max-w-none">
              <figure className="kz-folio overflow-hidden bg-[#f5e9cf]" style={{ rotate: `${v.tilt}deg` }}>
                {images[v.slot] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={cdnImage(images[v.slot].url, 700)}
                    alt={images[v.slot].alt}
                    loading="lazy"
                    className="aspect-[4/5] w-full object-cover object-top"
                    style={v.zoom}
                  />
                ) : (
                  <span aria-hidden="true" className="block aspect-[4/5] w-full bg-[#ebd9b2]" />
                )}
              </figure>
              <h3 className="kz-serif mt-7 text-[1.6rem] leading-tight sm:mt-8 sm:text-[1.8rem]">
                <span className="kz-offset" style={{ ["--offset" as string]: `${v.ground}55` }}>
                  {v.title}
                </span>
              </h3>
              <p className="kz-body mt-1.5 text-[#4a3a29] sm:mt-2">{v.text}</p>
            </li>
          ))}
        </ul>
        <div className="sm:hidden">
          <RailArrows rail={rail} />
        </div>
      </div>
    </section>
  );
}

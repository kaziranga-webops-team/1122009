"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { ChapterTitle } from "@/components/kz/Motifs";
import { HERITAGE, type Heritage } from "@/lib/content/heritage";
import { useSiteImages } from "@/lib/content/siteImages";
import { cdnImage } from "@/lib/content/api";
import { SOFT } from "@/components/home/story/constants";

/* ═══ II. The land ══════════════════════════════════════════════════ */

const STATEMENT =
  "We are a student community drawing inspiration from the resilience, diversity and strength of Kaziranga National Park. Rooted together, rising together.";

function FillWord({ word, progress, range }: { word: string; progress: MotionValue<number>; range: [number, number] }) {
  const opacity = useTransform(progress, range, [0.2, 1]);
  return <motion.span style={{ opacity }}>{word} </motion.span>;
}

const VALUES: { slot: string; art: Heritage; title: string; text: string; tilt: number; offset: string; ground: string }[] = [
  { slot: "Home · About · A vibrant community", art: HERITAGE.kantha, title: "A vibrant community", text: "Students from every corner of India, in one house, looking out for each other online and off.", tilt: -2, offset: "lg:mt-0", ground: "#c8102e" },
  { slot: "Home · About · Social gatherings", art: HERITAGE.kamarupa, title: "Social gatherings", text: "Meetups in cities across India, so the people from your group chats become people you have met.", tilt: 1.5, offset: "lg:mt-24", ground: "#2343b8" },
  { slot: "Home · About · Competitions", art: HERITAGE.elephant, title: "Competitions", text: "Aarohan's cultural, technical and e-sports events, where the house competes as one team.", tilt: -1, offset: "lg:mt-8", ground: "#f6b51e" },
  { slot: "Home · About · Personal growth", art: HERITAGE.hoopoe, title: "Personal growth", text: "Guest sessions, revision sessions and the chance to lead a team or run an event.", tilt: 2, offset: "lg:mt-32", ground: "#0f5e48" },
];

export function TheLand() {
  const images = useSiteImages();
  const textRef = useRef<HTMLParagraphElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress: fill } = useScroll({ target: textRef, offset: ["start 0.85", "end 0.5"] });
  const words = STATEMENT.split(" ");

  return (
    <section id="land" className="kz-font relative scroll-mt-[var(--kz-header-h)] overflow-hidden bg-[#f5e9cf] pb-24 pt-20 text-[#1c130c] md:pb-32 md:pt-28">
      <div className="mx-auto max-w-[90rem] px-5 sm:px-8 md:px-12">
        <ChapterTitle>Named for a floodplain</ChapterTitle>

        <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_1.3fr] lg:gap-16">
          <p className="kz-lead max-w-xl text-[#4a3a29]">
            Kaziranga National Park lies on the south bank of the Brahmaputra in Assam. It has been a UNESCO World Heritage Site since 1985, and it is home to
            about two-thirds of the world&apos;s greater one-horned rhinos. The river floods it every monsoon, and every year it comes back greener.
          </p>
          <p ref={textRef} className="kz-serif text-[clamp(1.8rem,3.4vw,3rem)] leading-[1.12]">
            {reduce
              ? STATEMENT
              : words.map((w, i) => <FillWord key={i} word={w} progress={fill} range={[i / words.length, (i + 1) / words.length]} />)}
          </p>
        </div>

        <ul className="mt-14 grid grid-cols-1 gap-x-8 gap-y-8 sm:mt-20 sm:grid-cols-2 sm:gap-y-14 lg:grid-cols-4">
          {VALUES.map((v, i) => (
            <motion.li
              key={v.title}
              // Phones: a small picture beside the words, so all four fit in a few swipes.
              // Every other row puts the picture on the right, so the column zigzags.
              className={`flex items-start gap-4 sm:block ${i % 2 ? "flex-row-reverse" : ""} ${v.offset}`}
              initial={reduce ? false : { opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.7, delay: i * 0.08, ease: SOFT }}
            >
              <figure className="w-24 shrink-0 sm:w-auto" style={{ rotate: `${v.tilt}deg` }}>
                <div className="kz-folio overflow-hidden bg-[#f5e9cf]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={images[v.slot] ? cdnImage(images[v.slot].url, 700) : "/images/hero/kaziranga-day-1200.webp"}
                    alt={images[v.slot] ? images[v.slot].alt : v.art.alt}
                    loading="lazy"
                    className="aspect-[4/5] w-full object-cover object-top"
                  />
                </div>
              </figure>
              <div className="min-w-0">
                <h3 className="kz-serif text-[1.45rem] leading-tight sm:mt-8 sm:text-[1.9rem]">
                  <span className="kz-offset" style={{ ["--offset" as string]: `${v.ground}55` }}>
                    {v.title}
                  </span>
                </h3>
                <p className="kz-body mt-1.5 text-[#4a3a29] sm:mt-2">{v.text}</p>
                {/* The credit belongs to the original artwork, not to an uploaded picture. */}
              </div>
            </motion.li>
          ))}
        </ul>
      </div>
    </section>
  );
}

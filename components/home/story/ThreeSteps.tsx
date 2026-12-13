"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { JOIN_URL } from "@/components/kz/header/constants";
import { ChapterTitle, Stamp } from "@/components/kz/Motifs";

/* ═══ III. Three steps in — postage stamps ══════════════════════════ */

const STEPS = [
  { n: "1", title: "Say hi", text: "Fill the two-minute form and get added to the house WhatsApp groups.", cta: "Join the community", href: JOIN_URL, external: true, bg: "#e2387a", ink: "#fff", tilt: -3 },
  { n: "2", title: "Show up", text: "Find a meetup in your city — chai, treks and long conversations.", cta: "Find a meetup", href: "/meetups", external: false, bg: "#f6b51e", ink: "#1c130c", tilt: 2 },
  { n: "3", title: "Jump in", text: "Catch a guest session, enter Aarohan, or help run the next event.", cta: "See events", href: "/events", external: false, bg: "#0f5e48", ink: "#f5e9cf", tilt: -1.5 },
];

export function ThreeSteps() {
  const reduce = useReducedMotion();
  return (
    <section id="steps" className="kz-font kz-halftone relative overflow-x-clip scroll-mt-[var(--kz-header-h)] bg-[#2343b8] pb-24 pt-20 text-[#f5e9cf] md:pb-32 md:pt-28" style={{ ["--dot" as string]: "rgba(10,20,80,0.55)" }}>
      <div className="mx-auto max-w-[90rem] px-5 sm:px-8 md:px-12">
        <ChapterTitle className="text-[#f6b51e]" offset="#e2387a">
          Three steps into the house
        </ChapterTitle>
        <p className="kz-lead mt-6 max-w-xl text-[#f5e9cf]/85">No application and no fee. One short form and you are in the house's WhatsApp groups.</p>

        <ol className="mt-10 grid grid-cols-1 gap-7 md:mt-14 md:grid-cols-3 md:gap-8">
          {STEPS.map((s, i) => {
            const Wrapper = s.external ? "a" : Link;
            return (
              <motion.li
                key={s.n}
                initial={reduce ? false : { opacity: 0, y: -50, rotate: s.tilt - 10 }}
                whileInView={{ opacity: 1, y: 0, rotate: s.tilt }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ type: "spring", stiffness: 120, damping: 13, delay: i * 0.15 }}
              >
                <Wrapper
                  href={s.href}
                  {...(s.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className="kz-focus group flex items-center gap-5 transition-transform duration-500 [transition-timing-function:cubic-bezier(0.34,1.4,0.64,1)] hover:-translate-y-2 md:block"
                >
                  {/* Phones: a small stamp with the step number, its words beside it. */}
                  <Stamp bg="#f5e9cf" className="w-[6.5rem] shrink-0 md:w-auto">
                    <div className="relative flex aspect-square flex-col justify-between overflow-hidden p-3 md:aspect-[4/3] md:p-6" style={{ background: s.bg, color: s.ink }}>
                      <span aria-hidden="true" className="kz-display absolute -bottom-3 right-1 text-[5.5rem] leading-none opacity-40 md:-right-2 md:-top-8 md:bottom-auto md:text-[10rem] md:opacity-25">
                        {s.n}
                      </span>
                      <span className="kz-sign relative mt-4 hidden text-[0.8rem] uppercase tracking-[0.16em] md:block">Step {s.n}</span>
                      <h3 className="kz-serif relative hidden text-[2.3rem] md:block">{s.title}</h3>
                    </div>
                  </Stamp>
                  <div className="min-w-0">
                    <p className="kz-serif text-[1.6rem] leading-tight md:hidden">{s.title}</p>
                    <p className="kz-body mt-1 text-[#f5e9cf]/90 md:mt-5">{s.text}</p>
                    <span className="kz-sign mt-2 inline-flex items-center gap-2 text-[0.78rem] uppercase tracking-[0.12em] text-[#f6b51e] md:mt-3 md:text-[0.82rem]">
                      {s.cta}
                      <ArrowRight size={15} className="transition-transform duration-300 group-hover:translate-x-1" />
                    </span>
                  </div>
                </Wrapper>
              </motion.li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

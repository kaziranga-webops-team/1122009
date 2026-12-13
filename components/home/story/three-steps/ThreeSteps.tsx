"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { ChapterTitle } from "@/components/kz/Motifs";
import { Doorway } from "@/components/home/story/three-steps/Doorway";
import { STEPS } from "@/components/home/story/three-steps/constants";

/* ═══ Three steps in: up the front steps, and the door opens ═══════════ */

/**
 * Comes after "What the house does": first what's inside, then the way in.
 * The door stays shut until the section is on screen, then opens a crack on
 * the first step. Taking the next steps opens it further, which is the pull
 * to read all three.
 */
export function ThreeSteps() {
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const [seen, setSeen] = useState(false);
  const s = STEPS[step];
  const Cta = s.external ? "a" : Link;

  return (
    <motion.section
      id="steps"
      onViewportEnter={() => setSeen(true)}
      viewport={{ once: true, amount: 0.4 }}
      className="kz-font kz-halftone relative scroll-mt-[var(--kz-header-h)] overflow-x-clip bg-[#2343b8] pb-20 pt-20 text-[#f5e9cf] md:pb-28 md:pt-28"
      style={{ ["--dot" as string]: "rgba(10,20,80,0.55)" }}
    >
      <div className="mx-auto grid max-w-[90rem] gap-x-16 gap-y-8 px-5 sm:px-8 md:px-12 lg:grid-cols-[1fr_1fr] lg:items-center">
        <div className="lg:col-start-1 lg:row-start-1 lg:self-end">
          <ChapterTitle className="text-[#f6b51e]" offset="#e2387a">
            Three steps into the house
          </ChapterTitle>
          <p className="kz-lead mt-6 max-w-xl text-[#f5e9cf]/85">No application and no fee. Take a step and the door opens a little; take all three and you are in.</p>
        </div>

        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <Doorway step={step} angle={seen ? s.open : 0} onPick={setStep} />
        </div>

        <div id="steps-panel" aria-live="polite" className="min-h-[11.5rem] lg:col-start-1 lg:row-start-2 lg:self-start">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={step}
              initial={reduce ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <h3 className="kz-serif text-[2.2rem] leading-tight text-[#f6b51e] md:text-[2.6rem]">{s.title}</h3>
              <p className="kz-lead mt-3 max-w-md text-[#f5e9cf]/90">{s.text}</p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Cta
                  href={s.href}
                  {...(s.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className="kz-btn kz-focus group bg-[#f6b51e] text-[#1c130c]"
                >
                  {s.cta} <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" />
                </Cta>
                {step < STEPS.length - 1 && (
                  <button type="button" onClick={() => setStep(step + 1)} className="kz-btn kz-btn--outline kz-focus">
                    Next step
                  </button>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </motion.section>
  );
}

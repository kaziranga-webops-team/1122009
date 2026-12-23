"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ChapterTitle } from "@/components/kz/Motifs";
import { SOFT } from "@/components/home/story/constants";
import { STEPS } from "@/components/home/story/three-steps/constants";
import { StepStamp } from "@/components/home/story/three-steps/StepStamp";
import { useStepsTaken } from "@/components/home/story/three-steps/useStepsTaken";

/* ═══ Three steps in: three stamps, postmarked as you take them ═══════ */

/**
 * Comes after "What the house does": first what's inside, then the way in.
 * All three steps show at once in one short band, as stamps worth ₹0. Taking a step postmarks
 * its stamp with the date, and the browser remembers, so a visitor who comes
 * back sees how far they have got.
 */
export function ThreeSteps() {
  const reduce = useReducedMotion();
  const { taken, fresh, take } = useStepsTaken();
  const done = STEPS.filter((_, i) => taken[i]).length;

  return (
    <section
      id="steps"
      className="kz-font kz-halftone relative scroll-mt-[var(--kz-header-h)] overflow-x-clip bg-[#2343b8] py-14 text-[#f5e9cf] md:py-16"
      style={{ ["--dot" as string]: "rgba(10,20,80,0.55)" }}
    >
      <div className="mx-auto max-w-[90rem] px-5 sm:px-8 md:px-12">
        <div className="gap-10 lg:flex lg:items-end lg:justify-between">
          <ChapterTitle className="text-[#f6b51e]" offset="#e2387a">
            Three steps into the house
          </ChapterTitle>
          <p aria-live="polite" className="kz-lead mt-4 max-w-md text-[#f5e9cf]/85 lg:mt-0 lg:shrink-0 lg:basis-[24rem]">
            {done === STEPS.length ? (
              "All three stamped. Welcome home."
            ) : done > 0 ? (
              `${done} of ${STEPS.length} stamped. Take a step and it gets postmarked.`
            ) : (
              "No application and no fee. Take a step and its stamp gets postmarked."
            )}
          </p>
        </div>

        <ol className="mt-9 grid gap-7 lg:mt-11 lg:grid-cols-3 lg:gap-8 xl:gap-12">
          {STEPS.map((s, i) => (
            <motion.li
              key={s.title}
              initial={reduce ? false : { opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.7, delay: i * 0.08, ease: SOFT }}
            >
              <StepStamp step={s} n={i + 1} taken={taken[i]} thump={fresh === i} onTake={() => take(i)} />
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  );
}

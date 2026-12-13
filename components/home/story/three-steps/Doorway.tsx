"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { SOFT } from "@/components/home/story/constants";
import { STEPS } from "@/components/home/story/three-steps/constants";

/**
 * The front door of the house with three stone steps up to it. Each step
 * taken swings the door further open on a warm room; what waits inside
 * changes with the step. A gamosa lies across the threshold: in Assam a
 * guest is welcomed with one.
 */
export function Doorway({ step, angle, onPick }: { step: number; angle: number; onPick: (i: number) => void }) {
  const reduce = useReducedMotion();
  const swing = { duration: reduce ? 0 : 0.7, ease: SOFT };
  const Inside = STEPS[step].Icon;

  return (
    <div className="mx-auto flex w-full flex-col items-center [--door:9rem] [--rise:2.6rem] sm:[--door:13rem] sm:[--rise:3rem] lg:[--door:16rem]">
      {/* the door in its arched red frame */}
      <div aria-hidden="true" className="relative aspect-[5/7] w-[var(--door)] rounded-t-full border-[10px] border-b-0 border-[#c8102e]">
        <div className="absolute inset-0 overflow-hidden rounded-t-full" style={{ perspective: "700px", background: "radial-gradient(circle at 50% 62%, #fff1c4 0%, #f6b51e 42%, #9c5d14 100%)" }}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={step}
              className="absolute inset-0 grid place-items-center pt-[18%] text-[#1c130c]"
              initial={reduce ? false : { opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduce ? undefined : { opacity: 0, scale: 0.85 }}
              transition={{ duration: 0.25 }}
            >
              <Inside className="h-11 w-11 sm:h-14 sm:w-14" strokeWidth={1.6} />
            </motion.span>
          </AnimatePresence>

          <motion.span className="absolute inset-y-0 left-0 w-1/2 origin-left" initial={false} animate={{ rotateY: angle }} transition={swing}>
            <Leaf side="left" />
          </motion.span>
          <motion.span className="absolute inset-y-0 right-0 w-1/2 origin-right" initial={false} animate={{ rotateY: -angle }} transition={swing}>
            <Leaf side="right" />
          </motion.span>
        </div>
      </div>

      {/* the threshold */}
      <div aria-hidden="true" className="kz-gamosa kz-gamosa--thin w-[calc(var(--door)+1.25rem)]" />

      {/* the steps, top one first: step 3 is the last one before the door */}
      <ol className="flex w-full flex-col items-center" aria-label="Three steps into the house">
        {STEPS.map((s, i) => ({ s, i }))
          .reverse()
          .map(({ s, i }) => {
            const on = i === step;
            const done = i < step;
            return (
              <li key={s.title} className="contents">
                <button
                  type="button"
                  onClick={() => onPick(i)}
                  aria-pressed={on}
                  aria-controls="steps-panel"
                  className={`kz-focus flex h-12 items-center sm:h-14 justify-center gap-3 border-t-[6px] border-b-2 border-b-black/15 transition-[background-color,transform] duration-200 hover:-translate-y-0.5 ${
                    on ? "border-t-[#ffd970] bg-[#f6b51e] text-[#1c130c]" : done ? "border-t-[#fffaf0] bg-[#f5e9cf] text-[#1c130c]" : "border-t-[#efe3c8] bg-[#d8c9a8] text-[#1c130c]/75 hover:bg-[#e6d8ba]"
                  }`}
                  style={{ width: `calc(var(--door) + var(--rise) * ${3 - i})` }}
                >
                  <span className="kz-display text-[1.6rem] leading-none">{i + 1}</span>
                  <span className="kz-sign text-[0.9rem] uppercase tracking-[0.14em]">{s.title}</span>
                </button>
              </li>
            );
          })}
      </ol>
    </div>
  );
}

/** One leaf of the door: forest green with brass-lined panels and a knob at the meeting edge. */
function Leaf({ side }: { side: "left" | "right" }) {
  return (
    <span className={`absolute inset-0 block bg-[#0f5e48] ${side === "left" ? "border-r border-[#0a3b2f]" : "border-l border-[#0a3b2f]"}`}>
      <span className="absolute inset-x-[18%] top-[30%] h-[26%] rounded-[2px] border border-[#e3a936]/55" />
      <span className="absolute inset-x-[18%] bottom-[8%] h-[26%] rounded-[2px] border border-[#e3a936]/55" />
      <span className={`absolute top-[60%] h-2.5 w-2.5 rounded-full bg-[#e3a936] ${side === "left" ? "right-[10%]" : "left-[10%]"}`} />
    </span>
  );
}

"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { SOFT } from "@/components/home/story/constants";

/* ═══ The greeting — one line, every language of the house ══════════ */

const GREETINGS: { text: string; lang: string; code: string; dir?: "rtl" }[] = [
  { text: "Welcome", lang: "English", code: "en" },
  { text: "स्वागत है", lang: "Hindi", code: "hi" },
  { text: "வணக்கம்", lang: "Tamil", code: "ta" },
  { text: "স্বাগতম", lang: "Bengali", code: "bn" },
  { text: "स्वागत अछि", lang: "Maithili", code: "mai" },
  { text: "స్వాగతం", lang: "Telugu", code: "te" },
  { text: "स्वागत आहे", lang: "Marathi", code: "mr" },
  { text: "স্বাগতম", lang: "Assamese", code: "as" },
  { text: "સ્વાગત છે", lang: "Gujarati", code: "gu" },
  { text: "स्वागत बा", lang: "Bhojpuri", code: "bho" },
  { text: "ಸ್ವಾಗತ", lang: "Kannada", code: "kn" },
  { text: "ਜੀ ਆਇਆਂ ਨੂੰ", lang: "Punjabi", code: "pa" },
  { text: "സ്വാഗതം", lang: "Malayalam", code: "ml" },
  { text: "येवकार", lang: "Konkani", code: "kok" },
  { text: "ସ୍ୱାଗତ", lang: "Odia", code: "or" },
  { text: "स्वागत छ", lang: "Nepali", code: "ne" },
  { text: "خوش آمدید", lang: "Urdu", code: "ur", dir: "rtl" },
  { text: "ڀلي ڪري آيا", lang: "Sindhi", code: "sd", dir: "rtl" },
];

/**
 * The house is from everywhere, so its welcome is too: one line that turns
 * through the major languages of its regions, each named in English beside
 * it. Tap it for the next one; hovering holds it still. With reduced motion
 * it never turns by itself, but a tap still does.
 *
 * Languages are added only once a speaker has checked the spelling (Dogri,
 * Santali, Manipuri and Magahi are waiting for that).
 */
export default function Greeting() {
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  const [held, setHeld] = useState(false);
  // Bumped on every tap, so the timer starts over and a tap is never undone a moment later.
  const [taps, setTaps] = useState(0);

  useEffect(() => {
    if (reduce || held) return;
    const t = window.setInterval(() => setI((n) => (n + 1) % GREETINGS.length), 2200);
    return () => window.clearInterval(t);
  }, [reduce, held, taps]);

  const g = GREETINGS[i];
  return (
    <p className="mt-5 h-[2.6rem] overflow-hidden sm:h-[3rem]">
      <span className="sr-only">Welcome, in every language of the house.</span>
      <button
        type="button"
        onClick={() => {
          setI((n) => (n + 1) % GREETINGS.length);
          setTaps((n) => n + 1);
        }}
        onMouseEnter={() => setHeld(true)}
        onMouseLeave={() => setHeld(false)}
        aria-label="Show welcome in another language"
        className="group flex h-full items-baseline gap-3 rounded-[6px] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f6b51e]"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={i}
            aria-hidden="true"
            className="flex items-baseline gap-3"
            initial={reduce ? { opacity: 0 } : { y: "110%", opacity: 0 }}
            animate={{ y: "0%", opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { y: "-110%", opacity: 0 }}
            transition={{ duration: reduce ? 0.15 : 0.45, ease: SOFT }}
          >
            <span lang={g.code} dir={g.dir} className="text-[clamp(1.7rem,3vw,2.4rem)] font-semibold leading-none text-[#f5e9cf]">
              {g.text}
            </span>
            <span className="kz-sign text-[0.74rem] uppercase tracking-[0.14em] text-[#f6b51e]">in {g.lang}</span>
          </motion.span>
        </AnimatePresence>
      </button>
    </p>
  );
}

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
  { text: "స్వాగతం", lang: "Telugu", code: "te" },
  { text: "स्वागत आहे", lang: "Marathi", code: "mr" },
  { text: "સ્વાગત છે", lang: "Gujarati", code: "gu" },
  { text: "ಸ್ವಾಗತ", lang: "Kannada", code: "kn" },
  { text: "സ്വാഗതം", lang: "Malayalam", code: "ml" },
  { text: "ਜੀ ਆਇਆਂ ਨੂੰ", lang: "Punjabi", code: "pa" },
  { text: "ସ୍ୱାଗତ", lang: "Odia", code: "or" },
  { text: "স্বাগতম", lang: "Assamese", code: "as" },
  { text: "خوش آمدید", lang: "Urdu", code: "ur", dir: "rtl" },
];

/**
 * The house is from everywhere, so its welcome is too: one line that turns
 * through the languages of its members, each named in English beside it.
 */
export default function Greeting() {
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);

  useEffect(() => {
    if (reduce) return;
    const t = window.setInterval(() => setI((n) => (n + 1) % GREETINGS.length), 2200);
    return () => window.clearInterval(t);
  }, [reduce]);

  const g = GREETINGS[i];
  return (
    <p className="mt-5 flex h-[2.6rem] items-baseline gap-3 overflow-hidden sm:h-[3rem]">
      <span className="sr-only">Welcome, in every language of the house.</span>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={i}
          aria-hidden="true"
          className="flex items-baseline gap-3"
          initial={{ y: "110%", opacity: 0 }}
          animate={{ y: "0%", opacity: 1 }}
          exit={{ y: "-110%", opacity: 0 }}
          transition={{ duration: 0.45, ease: SOFT }}
        >
          <span lang={g.code} dir={g.dir} className="text-[clamp(1.7rem,3vw,2.4rem)] font-semibold leading-none text-[#f5e9cf]">
            {g.text}
          </span>
          <span className="kz-sign text-[0.74rem] uppercase tracking-[0.14em] text-[#f6b51e]">in {g.lang}</span>
        </motion.span>
      </AnimatePresence>
    </p>
  );
}

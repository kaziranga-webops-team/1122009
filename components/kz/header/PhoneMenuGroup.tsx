"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import type { NavLink } from "./types";

/** Starts softly and settles slowly, so the list seems to unroll. */
const UNROLL = [0.32, 0.08, 0.24, 1] as const;

/**
 * One family of pages in the phone menu ("The house"): tapped, a line draws
 * itself under the name and its pages drop down in place. It starts open when you
 * are on one of them, so you can see where you are.
 */
export default function PhoneMenuGroup({ item, isActive, onGo, reduce }: { item: { label: string; id: string; links: NavLink[] }; isActive: (href: string) => boolean; onGo: () => void; reduce: boolean | null }) {
  const within = item.links.some((l) => isActive(l.href));
  const [open, setOpen] = useState(within);
  const panel = useRef<HTMLDivElement>(null);
  const id = `phone-${item.id}`;

  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className={`kz-serif flex min-h-[3.25rem] w-full items-center justify-between text-left text-[1.7rem] leading-none outline-none transition-colors focus-visible:underline ${within ? "text-[#f6b51e]" : "text-[#f5e9cf]"}`}
      >
        <span className="relative">
          {item.label}
          <span aria-hidden className={`absolute inset-x-0 -bottom-2 h-0.5 origin-left bg-current transition-transform duration-500 ease-[cubic-bezier(0.32,0.08,0.24,1)] motion-reduce:transition-none ${open ? "scale-x-100" : "scale-x-0"}`} />
        </span>
        <ChevronDown size={22} aria-hidden className={`opacity-60 transition-transform duration-500 ease-[cubic-bezier(0.32,0.08,0.24,1)] motion-reduce:transition-none ${open ? "rotate-180" : ""}`} />
      </button>
      <motion.div
        ref={panel}
        id={id}
        // Closed, its links can be neither seen nor reached by keyboard.
        inert={!open}
        initial={false}
        animate={open ? { height: "auto", opacity: 1 } : { height: 0, opacity: 0 }}
        transition={reduce ? { duration: 0 } : { height: { duration: 0.5, ease: UNROLL }, opacity: { duration: open ? 0.4 : 0.25, ease: UNROLL } }}
        // On a short screen the last page could open below the fold.
        onAnimationComplete={() => open && panel.current?.scrollIntoView({ block: "nearest", behavior: reduce ? "instant" : "smooth" })}
        className="overflow-hidden"
      >
        <ul className="pb-2 pt-3">
          {item.links.map((l, i) => {
            const here = isActive(l.href);
            return (
              <motion.li
                key={l.href}
                initial={false}
                animate={open || reduce ? { opacity: 1, y: 0 } : { opacity: 0, y: -10 }}
                transition={reduce ? { duration: 0 } : { duration: 0.45, delay: open ? 0.08 + i * 0.05 : 0, ease: UNROLL }}
              >
                <Link
                  href={l.href}
                  onClick={onGo}
                  aria-current={here ? "page" : undefined}
                  className={`flex min-h-12 items-center text-[1.2rem] font-medium leading-tight outline-none transition-colors focus-visible:underline ${here ? "text-[#f6b51e]" : "text-[#f5e9cf] hover:text-[#f6b51e]"}`}
                >
                  {l.label}
                </Link>
              </motion.li>
            );
          })}
        </ul>
      </motion.div>
    </>
  );
}

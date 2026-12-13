"use client";

import type { Dispatch, RefObject, SetStateAction } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, ChevronDown } from "lucide-react";
import { LINK_ICONS, SOFT } from "./constants";
import type { NavLink } from "./types";

/** One menu in the laptop bar ("The house"): opens on hover or click, and lists its pages with an icon and a line each. */
export default function NavMenu({
  item,
  openId,
  setOpenId,
  hoverOpen,
  hoverLeave,
  openedByHover,
  isActive,
  topLink,
  reduce,
}: {
  item: { label: string; id: string; links: NavLink[] };
  openId: string | null;
  setOpenId: Dispatch<SetStateAction<string | null>>;
  hoverOpen: (id: string) => void;
  hoverLeave: () => void;
  openedByHover: RefObject<boolean>;
  isActive: (href: string) => boolean;
  topLink: (active: boolean) => string;
  reduce: boolean | null;
}) {
  const open = openId === item.id;
  const active = item.links.some((l) => isActive(l.href));
  return (
    <li className="relative" onMouseEnter={() => hoverOpen(item.id)} onMouseLeave={hoverLeave}>
      <button type="button" aria-expanded={open} aria-controls={`nav-${item.id}`} onClick={() => {
          if (open && openedByHover.current) openedByHover.current = false;
          else setOpenId(open ? null : item.id);
        }} className={topLink(active || open)}>
        {item.label}
        <ChevronDown size={15} className={`transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
        {active && <span aria-hidden="true" className="absolute inset-x-3 bottom-1 h-[2px] bg-[#c8102e]" />}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            id={`nav-${item.id}`}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6, transition: { duration: 0.15 } }}
            transition={{ duration: 0.26, ease: SOFT }}
            // Hangs from the right edge of its button (it is the last item), just under the bar.
            className="absolute right-0 top-full w-[22rem] pt-2"
          >
            <ul className="rounded-[16px] border border-[#1c130c]/10 bg-[#fffaf0] p-2 text-[#1c130c] shadow-[0_18px_40px_-20px_rgba(28,19,12,0.45)]">
              {item.links.map((l) => {
                const here = isActive(l.href);
                const Icon = LINK_ICONS[l.href] ?? BookOpen;
                return (
                  <li key={l.href} className={l.sep ? "mt-1.5 border-t border-[#1c130c]/10 pt-1.5" : undefined}>
                    <Link
                      href={l.href}
                      onClick={() => setOpenId(null)}
                      aria-current={here ? "page" : undefined}
                      className={`kz-focus group flex items-start gap-3 rounded-[8px] px-3 py-3 transition-colors duration-200 ${here ? "bg-[#c8102e]/[0.08]" : "hover:bg-[#1c130c]/[0.05]"}`}
                    >
                      <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-[8px] transition-transform duration-200 group-hover:-translate-y-0.5 ${here ? "bg-[#c8102e] text-[#f5e9cf]" : "bg-[#2343b8] text-[#f6b51e]"}`}>
                        <Icon size={17} aria-hidden="true" />
                      </span>
                      <span className="min-w-0">
                        <span className={`block text-[0.98rem] font-semibold leading-tight ${here ? "text-[#c8102e]" : ""}`}>{l.label}</span>
                        {l.line && <span className="mt-1 block text-[0.82rem] leading-snug text-[#5e4a35]">{l.line}</span>}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}

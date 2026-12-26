"use client";

import type { Dispatch, RefObject, SetStateAction } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, BookOpen, ChevronDown } from "lucide-react";
import { LINK_ICONS, LINK_TILES, SOFT } from "./constants";
import { useGlide } from "./Glide";
import NavLine from "./NavLine";
import type { NavLink } from "./types";

/** The panel cut down to nothing at the bar, and whole. */
const ROLLED = "inset(0px -48px 100% -48px)";
const OPEN = "inset(0px -48px -72px -48px)";

/**
 * One menu in the laptop bar ("The House"): opens on hover or click, and lists
 * its pages with an icon and a line each. On one of those pages the button
 * takes that page's name, and still opens the same list.
 */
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
  const glide = useGlide();
  const open = openId === item.id;
  const current = item.links.find((l) => isActive(l.href));
  return (
    <li className="relative" onMouseEnter={() => hoverOpen(item.id)} onMouseLeave={hoverLeave}>
      <button type="button" aria-expanded={open} aria-controls={`nav-${item.id}`} onClick={() => {
          if (open && openedByHover.current) openedByHover.current = false;
          else setOpenId(open ? null : item.id);
        }} aria-label={current ? `${current.label}, in ${item.label}` : undefined} className={topLink(!!current || open)}>
        {current?.label ?? item.label}
        <ChevronDown size={15} className={`transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
        {current ? <NavLine key={current.href} page={current.href} /> : <span aria-hidden="true" className="kz-nav-dot" />}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            id={`nav-${item.id}`}
            // Unrolls from the bar in one motion. The cut is wider than the panel, so its shadow shows.
            initial={reduce ? { opacity: 0 } : { opacity: 0, clipPath: ROLLED }}
            animate={reduce ? { opacity: 1 } : { opacity: 1, clipPath: OPEN }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, clipPath: ROLLED, transition: { duration: 0.22, ease: "easeIn" } }}
            transition={{ duration: 0.45, ease: SOFT, opacity: { duration: 0.15 } }}
            // Hangs from the right edge of its button (it is the last item), just under the bar.
            className="absolute right-0 top-full w-[25rem] pt-2"
          >
            <ul {...glide.list} className="relative rounded-[16px] border border-[#1c130c]/10 bg-[#fffaf0] p-2 text-[#1c130c] shadow-[0_18px_40px_-20px_rgba(28,19,12,0.45)]">
              <li aria-hidden="true" role="presentation">{glide.patch}</li>
              {item.links.map((l, i) => {
                const here = isActive(l.href);
                const Icon = LINK_ICONS[l.href] ?? BookOpen;
                return (
                  <motion.li
                    key={l.href}
                    initial={reduce ? false : { opacity: 0, y: -12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: 0.05 + i * 0.045, ease: SOFT }}
                    className={l.sep ? "mt-1.5 border-t border-[#1c130c]/10 pt-1.5" : undefined}
                  >
                    <Link
                      data-glide
                      href={l.href}
                      onClick={() => setOpenId(null)}
                      aria-current={here ? "page" : undefined}
                      className={`kz-focus group relative flex items-center gap-3 rounded-[10px] px-3 py-3 ${here ? "bg-[#c8102e]/[0.08]" : ""}`}
                    >
                      <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-[8px] transition-transform duration-300 group-hover:scale-110 ${LINK_TILES[l.href] ?? "bg-[#2343b8] text-[#f6b51e]"}`}>
                        <Icon size={17} aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={`block text-[0.98rem] font-semibold leading-tight ${here ? "text-[#c8102e]" : ""}`}>{l.label}</span>
                        {l.line && <span className="mt-1 block text-[0.82rem] leading-snug text-[#5e4a35]">{l.line}</span>}
                      </span>
                      <ArrowRight size={16} aria-hidden="true" className="shrink-0 -translate-x-2 text-[#c8102e] opacity-0 transition-[transform,opacity] duration-300 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100" />
                    </Link>
                  </motion.li>
                );
              })}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}

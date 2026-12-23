"use client";

import type { Dispatch, SetStateAction } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import { CURTAIN, SOCIALS, SOFT } from "./constants";
import type { NavItem, NavLink, PortalLink } from "./types";

/** The full-screen menu below laptop width: every page in one plain list, then the portal button and the house's socials. */
export default function PhoneMenu({
  sheet,
  setSheet,
  nav,
  isActive,
  portal,
  reduce,
}: {
  sheet: boolean;
  setSheet: Dispatch<SetStateAction<boolean>>;
  nav: NavItem[];
  isActive: (href: string) => boolean;
  portal: PortalLink;
  reduce: boolean | null;
}) {
  return (
    <AnimatePresence>
      {sheet && (
        <motion.div
          id="kz-menu"
          key="menu"
          role="dialog"
          aria-modal="true"
          aria-label="Site menu"
          initial={reduce ? { opacity: 0 } : { clipPath: "inset(0 0 100% 0)" }}
          animate={reduce ? { opacity: 1 } : { clipPath: "inset(0 0 0% 0)" }}
          exit={reduce ? { opacity: 0 } : { clipPath: "inset(0 0 100% 0)" }}
          transition={{ duration: reduce ? 0.2 : 0.55, ease: CURTAIN }}
          className="kz-font kz-cloth fixed inset-0 z-40 overflow-y-auto bg-[#c8102e] text-[#f5e9cf]"
          data-lenis-prevent
        >
          <div className="mx-auto flex min-h-full max-w-md flex-col px-6 pb-10 pt-[calc(var(--kz-header-h)+1.5rem)] sm:px-8">
            <nav aria-label="Main" className="flex-1">
              {/* every page, one even list, in the same order as the bar */}
              <ul className="space-y-1">
                {/* Home first in the phone menu: the logo is easy to miss as a way back. */}
                {[{ label: "Home", href: "/" }, ...nav.flatMap((item): NavLink[] => ("links" in item ? item.links : [item]))]
                  .map((l, i) => {
                    const active = isActive(l.href);
                    return (
                      <motion.li key={l.href} initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={{ duration: 0.45, delay: 0.14 + i * 0.05, ease: SOFT }}>
                        <Link
                          href={l.href}
                          onClick={() => setSheet(false)}
                          aria-current={active ? "page" : undefined}
                          className={`kz-serif flex min-h-[3.25rem] items-center justify-between border-b border-[#f5e9cf]/15 text-[1.7rem] leading-none outline-none transition-colors focus-visible:underline ${active ? "text-[#f6b51e]" : "text-[#f5e9cf] hover:text-[#f6b51e]"}`}
                        >
                          {l.label}
                          <ChevronDown size={22} className="-rotate-90 opacity-60" aria-hidden />
                        </Link>
                      </motion.li>
                    );
                  })}
              </ul>

            </nav>

            <motion.div className="mt-10 space-y-6" initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={{ duration: 0.45, delay: 0.46, ease: SOFT }}>
              <Link
                href={portal.href}
                onClick={() => setSheet(false)}
                className="kz-btn kz-focus w-full justify-center bg-[#f6b51e] text-[0.95rem] text-[#1c130c] active:scale-[0.98]"
              >
                <portal.Icon size={17} aria-hidden /> {portal.label}
              </Link>
              <ul className="flex justify-center gap-3">
                {SOCIALS.map(({ Icon, href, label }) => (
                  <li key={label} className="relative">
                    {href ? (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={label}
                        data-brand={label.toLowerCase()}
                        className="kz-social kz-focus grid h-11 w-11 place-items-center rounded-full border border-white/30"
                      >
                        <Icon size={16} />
                      </a>
                    ) : (
                      // Not ready yet (the Discord server): shown, but not a link, as in the footer.
                      <>
                        <span role="img" aria-label={`${label}, coming soon`} className="grid h-11 w-11 place-items-center rounded-full border border-white/30">
                          <Icon size={16} className="opacity-60" />
                        </span>
                        <span aria-hidden="true" className="absolute -right-1.5 -top-2 rounded-full bg-[#f6b51e] px-1.5 py-px text-[0.58rem] font-bold uppercase tracking-wide text-[#1c130c]">
                          Soon
                        </span>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from "framer-motion";
import { useLenis } from "lenis/react";
import { BookOpen, ChevronDown, Crown, HeartHandshake, Landmark, LogIn, LayoutDashboard, MapPin, Tv, Users } from "lucide-react";

const LINK_ICONS: Record<string, typeof BookOpen> = { "/study": BookOpen, "/iitm": Landmark, "/council": Crown, "/contributors": HeartHandshake, "/meetups": MapPin, "/communities": Users, "/tak": Tv };
import { FaInstagram, FaLinkedinIn, FaWhatsapp, FaYoutube } from "react-icons/fa";
import { useAuth } from "@/context/AuthContext";
import AnnouncementBar from "@/components/kz/AnnouncementBar";
import { isPageHidden, useHiddenSections } from "@/lib/content/siteSections";
import { warmPublicData } from "@/lib/core/feeds";
import { hasHubSidebar } from "@/lib/study/hub";

/** How far the page scrolls before the announcement bar folds away: the bar's
    own height (2.5rem, see :root.kz-announce in app/styles/site/kz.css). Folding
    any sooner would leave a strip of page showing under the navbar until
    content pinned below it (the Study zone sidebar) caught up. */
const BAR_FOLD_AT = 40;

/** The house's WhatsApp sign-up form — the one CTA that repeats across the site. */
export const JOIN_URL = "https://forms.gle/Ac5Zxwn21cRMeEcy8";

type NavLink = { label: string; href: string; line?: string; /** A thin rule above this link, between two kinds of page. */ sep?: boolean };
type NavItem = { label: string; href: string } | { label: string; id: string; links: NavLink[] };

// The pages members use most stay one click away; the rest of the house sits
// in one short menu. Six items in the bar instead of eight, so the house's
// name fits beside them at a laptop's normal zoom.
const NAV: NavItem[] = [
  { label: "Study zone", href: "/study" },
  { label: "IITM corner", href: "/iitm" },
  { label: "Events", href: "/events" },
  { label: "Council", href: "/council" },
  { label: "Meetups", href: "/meetups" },
  {
    label: "The house",
    id: "house",
    links: [
      { label: "Contributors", href: "/contributors", line: "Members who help from outside the council." },
      { label: "Internal communities", href: "/communities", line: "Code, chess, music, debate and more." },
      { label: "Kaziranga Tak", href: "/tak", line: "The house news show and meme wall." },
    ],
  },
];

const SOCIALS = [
  { Icon: FaInstagram, href: "https://www.instagram.com/kaziranga_iitm/", label: "Instagram" },
  { Icon: FaWhatsapp, href: JOIN_URL, label: "WhatsApp" },
  { Icon: FaYoutube, href: "http://www.youtube.com/@KazirangaHouse", label: "YouTube" },
  { Icon: FaLinkedinIn, href: "https://www.linkedin.com/company/kaziranga-iitm", label: "LinkedIn" },
];

const SOFT = [0.22, 1, 0.36, 1] as const;
const CURTAIN = [0.76, 0, 0.24, 1] as const;

/**
 * Site header. At the top of a page it has no ground of its own, so it reads
 * as part of the page; once you scroll it becomes a solid bar. `ground` says
 * what it sits on at the top: the ivory paper of most pages, a coloured hero
 * (home) or the dark pages (Tak), so its text stays readable. On laptops and
 * up it shows the house's name, then Study zone, IITM corner, Events, Council,
 * Meetups and "The house", a menu (hover or click) with contributors,
 * communities and Kaziranga Tak. Smaller screens open a full-screen menu with
 * every page in one plain list.
 */
export default function KzHeader({ ground = "paper" }: { ground?: "paper" | "color" | "ink" }) {
  const pathname = usePathname();
  const reduce = useReducedMotion();
  const lenis = useLenis();
  const { user } = useAuth();
  const [sheet, setSheet] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [folded, setFolded] = useState(false);
  const [mounted, setMounted] = useState(false);
  const burger = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);
  // Laptops: a menu opens on hover too, and waits a moment before closing so
  // the pointer can travel from the button to the list.
  const hoverClose = useRef<number | undefined>(undefined);
  // A click that lands on a menu the hover just opened keeps it open.
  const openedByHover = useRef(false);
  const hoverOpen = (id: string) => {
    window.clearTimeout(hoverClose.current);
    if (openId !== id) openedByHover.current = true;
    setOpenId(id);
  };
  useEffect(() => () => window.clearTimeout(hoverClose.current), []);
  const hoverLeave = () => {
    window.clearTimeout(hoverClose.current);
    hoverClose.current = window.setTimeout(() => setOpenId(null), 180);
  };

  useEffect(() => setMounted(true), []);

  // Once this page has settled, the other pages' data loads quietly, so the
  // next page opens with its content in place.
  useEffect(() => warmPublicData(), []);

  // The bar's ground follows the real scroll position: on load (a reload can
  // restore and then reset it) and on every native scroll.
  useEffect(() => {
    const sync = () => {
      setScrolled(window.scrollY > 12);
      setFolded(window.scrollY > BAR_FOLD_AT);
    };
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    return () => window.removeEventListener("scroll", sync);
  }, [pathname]);

  // The bar stays at the top all the way down; it only gains its solid ground once you scroll.
  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", (y) => {
    setScrolled(y > 12);
    setFolded(y > BAR_FOLD_AT);
  });

  // The header's live height is shared with things pinned under it
  // (--kz-header-live in app/styles/site/kz.css). A layout effect, so the
  // class lands in the same frame as the bar's own fold and both move together.
  useLayoutEffect(() => {
    document.documentElement.classList.toggle("kz-bar-folded", folded);
    return () => document.documentElement.classList.remove("kz-bar-folded");
  }, [folded]);

  // Pages whose content starts right under the bar (the Study zone's sidebar
  // pages) have nothing behind it to read as its ground, so it is solid from
  // the top there, as it is on every page once you scroll.
  const solid = scrolled || hasHubSidebar(pathname);

  // The full-screen menu belongs to small screens; widening the window closes it.
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 1024px)");
    const close = () => {
      setSheet(false);
      setOpenId(null);
    };
    wide.addEventListener("change", close);
    return () => wide.removeEventListener("change", close);
  }, []);

  // The menu covers the page, so the page behind it must not scroll.
  useEffect(() => {
    if (sheet) lenis?.stop();
    else lenis?.start();
    document.body.style.overflow = sheet ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [sheet, lenis]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (sheet) burger.current?.focus();
      setSheet(false);
      setOpenId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sheet]);

  // A click anywhere outside the bar closes an open list.
  useEffect(() => {
    if (!openId) return;
    const onDown = (e: MouseEvent) => {
      if (!navRef.current?.contains(e.target as Node)) setOpenId(null);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [openId]);

  useEffect(() => {
    setSheet(false);
    setOpenId(null);
  }, [pathname]);

  const portal = user ? { href: "/dashboard", label: "My portal", Icon: LayoutDashboard } : { href: "/login", label: "Log in", Icon: LogIn };
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  // Pages switched off in the portal leave the menu; a family left empty goes too.
  const hidden = useHiddenSections();
  const nav: NavItem[] = NAV.map((item) => ("links" in item ? { ...item, links: item.links.filter((l) => !isPageHidden(hidden, l.href)) } : item)).filter(
    (item) => ("links" in item ? item.links.length > 0 : !isPageHidden(hidden, item.href))
  );

  // Light text while the bar sits over the dark page or a coloured hero.
  const lightText = !sheet && (ground === "ink" || (ground === "color" && !scrolled));
  const bar = sheet
    ? "bg-transparent text-[#f5e9cf]"
    : solid
      ? `${ground === "ink" ? "bg-[#1c130c] text-[#f5e9cf]" : "bg-[#f5e9cf] text-[#1c130c]"} shadow-[0_10px_30px_-22px_rgba(28,19,12,0.55)]`
      : `bg-transparent ${lightText ? "text-[#f5e9cf]" : "text-[#1c130c]"}`;

  const topLink = (active: boolean) =>
    `kz-focus relative inline-flex items-center gap-1.5 whitespace-nowrap px-2 py-2.5 text-[0.9rem] font-medium transition-colors xl:text-[0.95rem] 2xl:px-3 2xl:text-[1.02rem] ${
      active
        ? lightText
          ? "text-[#f6b51e]"
          : "text-[#c8102e]"
        : lightText
          ? "text-[#f5e9cf]/85 hover:text-[#f5e9cf]"
          : "text-[#1c130c]/80 hover:text-[#1c130c]"
    }`;

  return (
    <>
      <motion.header
        initial={false}
        transition={{ duration: reduce ? 0 : 0.5, ease: SOFT }}
        className="kz-font fixed inset-x-0 top-0 z-50"
      >
        {/* The announcement strip sits above the navbar, as on most sites. It
            shows at the top of the page and folds away once you scroll, so
            only the navbar stays pinned. It stays mounted while folded, so the
            page's top padding (--kz-header-h) never jumps. */}
        {!sheet && (
          <div className={`overflow-hidden transition-[max-height] duration-300 ease-out motion-reduce:transition-none ${folded ? "max-h-0" : "max-h-10"}`}>
            <AnnouncementBar place="website" />
          </div>
        )}
        <div className={`transition-[background-color,color,box-shadow] duration-500 ${bar}`}>
          <div className="mx-auto flex h-[var(--kz-nav-h)] max-w-[90rem] items-center justify-between gap-4 px-5 sm:px-8 md:px-12 xl:gap-6">
            <Link href="/" className="kz-focus flex shrink-0 items-center gap-3" onClick={() => setSheet(false)}>
              <Image src="/logo.png" alt="" width={44} height={44} priority className="h-10 w-10 rounded-full sm:h-11 sm:w-11" />
              <span className="kz-wordmark text-[1.45rem] sm:text-[1.65rem] lg:text-[1.45rem] xl:text-[1.65rem]">Kaziranga House</span>
            </Link>

            {/* ── every page, laptop and up ── */}
            <nav ref={navRef} aria-label="Main" className="hidden lg:block">
              <ul className="flex items-center gap-0 xl:gap-0.5">
                {nav.map((item, i) => {
                  if (!("links" in item)) {
                    const active = isActive(item.href);
                    return (
                      <li key={item.href}>
                        <Link href={item.href} aria-current={active ? "page" : undefined} className={topLink(active)}>
                          {item.label}
                          {active && <span aria-hidden="true" className="absolute inset-x-3 bottom-1 h-[2px] bg-[#c8102e]" />}
                        </Link>
                      </li>
                    );
                  }
                  const open = openId === item.id;
                  const active = item.links.some((l) => isActive(l.href));
                  return (
                    <li key={item.id} className="relative" onMouseEnter={() => hoverOpen(item.id)} onMouseLeave={hoverLeave}>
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
                })}
              </ul>
            </nav>

            <div className="flex shrink-0 items-center gap-2">
              {!sheet && (
                <Link
                  href={portal.href}
                  // The same signboard tag as the hero's "Join the house" (.kz-btn), so the page has one button shape; house red on the cream bar so it stands out.
                  className={`kz-btn kz-btn--sm kz-focus hidden whitespace-nowrap lg:inline-flex ${lightText ? "bg-[#f6b51e] text-[#1c130c] hover:brightness-105" : "kz-btn--red"}`}
                >
                  <portal.Icon size={14} aria-hidden />
                  {portal.label}
                </Link>
              )}

              {/* ── burger below laptop width ── */}
              <button
                ref={burger}
                type="button"
                aria-label={sheet ? "Close menu" : "Open menu"}
                aria-expanded={sheet}
                aria-controls="kz-menu"
                onClick={() => setSheet((v) => !v)}
                className={`kz-focus relative grid h-11 w-11 place-items-center rounded-full transition-colors duration-300 lg:hidden ${
                  sheet ? "bg-[#f5e9cf] text-[#1c130c]" : "bg-[#c8102e] text-[#f5e9cf]"
                }`}
              >
                <span className="relative block h-3 w-5">
                  <span
                    className={`absolute left-0 block h-[2px] w-full rounded-full bg-current transition-transform duration-500 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] ${
                      sheet ? "top-1/2 -translate-y-1/2 rotate-45" : "top-0"
                    }`}
                  />
                  <span
                    className={`absolute left-0 block h-[2px] w-full rounded-full bg-current transition-transform duration-500 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] ${
                      sheet ? "top-1/2 -translate-y-1/2 -rotate-45" : "bottom-0"
                    }`}
                  />
                </span>
              </button>
            </div>
          </div>
        </div>
      </motion.header>

      {/* Rendered into <body>: inside the page it would sit under the
          page-enter transform, and a fixed layer under a transformed
          ancestor is pinned to the page instead of the screen. */}
      {mounted &&
        createPortal(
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
                        <li key={label}>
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
                        </li>
                      ))}
                    </ul>
                  </motion.div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}

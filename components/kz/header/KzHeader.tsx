"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useMotionValueEvent, useReducedMotion, useScroll } from "framer-motion";
import { useLenis } from "lenis/react";
import { LogIn, LayoutDashboard } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import AnnouncementBar from "@/components/kz/announcement/AnnouncementBar";
import { isPageHidden, useHiddenSections } from "@/lib/content/siteSections";
import { warmPublicData } from "@/lib/core/feeds";
import { hasHubSidebar } from "@/lib/study/hub";
import BurgerButton from "./BurgerButton";
import { NAV, SOFT } from "./constants";
import DesktopNav from "./DesktopNav";
import PhoneMenu from "./PhoneMenu";
import type { NavItem, PortalLink } from "./types";

/** How far the page scrolls before the announcement bar folds away: the bar's
    own height (2.5rem, see :root.kz-announce in app/styles/site/kz.css). Folding
    any sooner would leave a strip of page showing under the navbar until
    content pinned below it (the Study zone sidebar) caught up. */
const BAR_FOLD_AT = 40;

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

  const portal: PortalLink = user ? { href: "/dashboard", label: "My portal", Icon: LayoutDashboard } : { href: "/login", label: "Log in", Icon: LogIn };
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
            <DesktopNav
              navRef={navRef}
              nav={nav}
              lightText={lightText}
              isActive={isActive}
              openId={openId}
              setOpenId={setOpenId}
              hoverOpen={hoverOpen}
              hoverLeave={hoverLeave}
              openedByHover={openedByHover}
              reduce={reduce}
            />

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
              <BurgerButton burgerRef={burger} sheet={sheet} setSheet={setSheet} />
            </div>
          </div>
        </div>
      </motion.header>

      {/* Rendered into <body>: inside the page it would sit under the
          page-enter transform, and a fixed layer under a transformed
          ancestor is pinned to the page instead of the screen. */}
      {mounted &&
        createPortal(
          <PhoneMenu sheet={sheet} setSheet={setSheet} nav={nav} isActive={isActive} portal={portal} reduce={reduce} />,
          document.body,
        )}
    </>
  );
}

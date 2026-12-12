"use client";

import { useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import { Lilita_One } from "next/font/google";
import { ArrowRight, X } from "lucide-react";
import { BAR_CHANGED, type BarItem, type BarPlace, type BarTheme } from "@/lib/content/announcementBar";

/** Margazhi's own display face, for the ribbon and the card's title. */
const lilita = Lilita_One({ weight: "400", subsets: ["latin"], display: "swap", preload: false });

/*
 * The announcement bar (lib/content/announcementBar.ts). "bar" is the slim strip that
 * scrolls slowly under the website's navbar and at the top of the portal.
 * Each announcement in it is one big link: a click anywhere on it opens the
 * announcement's link. It keeps moving under the pointer; it pauses only for
 * keyboard focus, and stands still for anyone who asks for reduced motion.
 * × hides it until the next page load: a refresh brings it back. "card" is
 * the larger panel on the Events page. Nothing shows when there is nothing
 * to announce.
 */

const LOOK: Record<BarTheme, { ground: string; ink: string; ribbon: string; ribbonInk: string; star: [string, string]; button: string; buttonInk: string }> = {
  // Margazhi's site: sky, clouds, a pale yellow ribbon with blue letters, yellow and pink stars.
  sky: {
    // a band of soft clouds repeated along the strip, over a clear sky
    ground: [
      "radial-gradient(34px 13px at 24px 38px, rgba(255,255,255,0.95), rgba(255,255,255,0) 72%) 0 0 / 210px 40px repeat-x",
      "radial-gradient(22px 9px at 52px 36px, rgba(255,255,255,0.9), rgba(255,255,255,0) 72%) 0 0 / 210px 40px repeat-x",
      "radial-gradient(40px 12px at 140px 2px, rgba(255,255,255,0.75), rgba(255,255,255,0) 72%) 0 0 / 210px 40px repeat-x",
      "radial-gradient(18px 7px at 170px 4px, rgba(255,255,255,0.7), rgba(255,255,255,0) 72%) 0 0 / 210px 40px repeat-x",
      "linear-gradient(180deg, #6cc0f0 0%, #9fd9fa 100%)",
    ].join(", "),
    ink: "#0b3d63",
    ribbon: "#fdec94",
    ribbonInk: "#0e7bbf",
    star: ["#f2c230", "#ef5f9c"],
    button: "#ffffff",
    buttonInk: "#0e7bbf",
  },
  house: { ground: "#1c130c", ink: "#f5e9cf", ribbon: "#f6b51e", ribbonInk: "#1c130c", star: ["#f6b51e", "#e2387a"], button: "#f6b51e", buttonInk: "#1c130c" },
  festive: { ground: "linear-gradient(90deg, #a50d26, #c8102e 50%, #a50d26)", ink: "#fff6e6", ribbon: "#f6b51e", ribbonInk: "#7a0a1c", star: ["#f6b51e", "#ffffff"], button: "#fff6e6", buttonInk: "#a50d26" },
};

/** Hidden with × for this page load only: client-side page changes keep it hidden, a refresh brings it back. */
let hiddenThisLoad: string | null = null;

/* ═══ ANNOUNCEMENT ARTWORK ═══════════════════════════════════════════════
 * The little drawing that rides with each look. CHANGE THIS FOR EACH BIG
 * ANNOUNCEMENT: it should echo the event's own branding.
 *   Now: Margazhi 27 (margazhi.iitmparadox.org): a plane on a dashed flight
 *   path, from the fest's "coming soon" page, on the "sky" look.
 * To announce something else: draw its motif in `Art` below for the look it
 * uses (sky, house or festive), keep it small (the bar is 40px tall), use
 * only the look's colours, and leave it decorative (aria-hidden). The text,
 * link, look and dates are not set here: super admins edit those in the
 * portal (Announcements → Website bar).
 * ════════════════════════════════════════════════════════════════════════ */
function Art({ theme, size }: { theme: BarTheme; size: "bar" | "card" }) {
  if (theme !== "sky") return null;
  if (size === "bar") {
    // a short dashed trail and the plane, after the ribbon
    return (
      <svg aria-hidden="true" viewBox="0 0 64 20" className="h-5 w-16 shrink-0" fill="none">
        <path d="M2 14 C 14 4, 26 18, 40 9" stroke="#0e7bbf" strokeWidth="1.5" strokeDasharray="3 3" strokeLinecap="round" />
        {/* the plane: Material Design "flight" icon (Apache 2.0), turned to fly along the trail */}
        <svg x="42" y="-1" width="20" height="20" viewBox="0 0 24 24">
          <path transform="rotate(68 12 12)" d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" fill="#0e7bbf" />
        </svg>
      </svg>
    );
  }
  // the card: a long looping flight path ending in the plane, top right
  return (
    <svg aria-hidden="true" viewBox="0 0 320 120" className="pointer-events-none absolute -right-4 -top-2 hidden h-32 w-80 sm:block" fill="none">
      <path d="M8 104 C 70 110, 96 60, 140 70 C 178 78, 168 104, 146 98 C 122 92, 150 40, 210 36 C 252 33, 270 22, 292 12" stroke="#0e7bbf" strokeWidth="2" strokeDasharray="5 6" strokeLinecap="round" opacity="0.75" />
      <svg x="284" y="-8" width="34" height="34" viewBox="0 0 24 24">
        <path transform="rotate(64 12 12)" d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" fill="#0e7bbf" />
      </svg>
    </svg>
  );
}

function Go({
  item,
  className,
  style,
  tabIndex,
  hidden,
  label,
  children,
}: {
  item: BarItem;
  className?: string;
  style?: CSSProperties;
  tabIndex?: number;
  hidden?: boolean;
  label?: string;
  children: React.ReactNode;
}) {
  const a11y = { "aria-hidden": hidden || undefined, "aria-label": label };
  if (!item.linkUrl) return <span className={className} style={style} {...a11y}>{children}</span>;
  return item.linkUrl.startsWith("/") ? (
    <Link href={item.linkUrl} className={className} style={style} tabIndex={tabIndex} {...a11y}>
      {children}
    </Link>
  ) : (
    <a href={item.linkUrl} target="_blank" rel="noopener noreferrer" className={className} style={style} tabIndex={tabIndex} {...a11y}>
      {children}
    </a>
  );
}

/** One announcement in the strip, all of it one link: the ribbon, the line, a pill that says where it goes. */
function Piece({ item, hidden }: { item: BarItem; hidden?: boolean }) {
  const look = LOOK[item.theme];
  return (
    <Go
      item={item}
      hidden={hidden}
      tabIndex={hidden ? -1 : undefined}
      label={item.linkUrl ? `${item.title}. ${item.message} ${item.linkLabel || "Find out more"}` : undefined}
      className="group/piece flex h-full shrink-0 items-center gap-3 px-6 outline-none focus-visible:underline"
    >
      <span
        className={`${lilita.className} -rotate-1 rounded-[3px] px-2 py-0.5 text-[0.82rem] uppercase tracking-[0.04em] shadow-[0_1px_0_rgba(0,0,0,0.12)]`}
        style={{ background: look.ribbon, color: look.ribbonInk }}
      >
        {item.title}
      </span>
      <Art theme={item.theme} size="bar" />
      {item.message && <span className="text-[0.88rem] font-semibold">{item.message}</span>}
      {item.linkUrl && (
        <span
          className="inline-flex h-7 items-center gap-1 rounded-full px-3 text-[0.8rem] font-bold shadow-[0_1px_2px_rgba(11,61,99,0.18)] transition-transform duration-200 group-hover/piece:translate-x-0.5"
          style={{ background: look.button, color: look.buttonInk }}
        >
          {item.linkLabel || "Find out more"} <ArrowRight size={13} aria-hidden="true" />
        </span>
      )}
      <span aria-hidden="true" className="pl-1 text-[0.8rem]" style={{ color: look.star[0] }}>
        ★
      </span>
      <span aria-hidden="true" className="text-[0.7rem]" style={{ color: look.star[1] }}>
        ✦
      </span>
    </Go>
  );
}

/** What is showing in a place now, from the server (cached for a minute there). */
function useBar(place: BarPlace, preview?: BarItem[]) {
  const [items, setItems] = useState<BarItem[]>(preview ?? []);
  useEffect(() => {
    if (preview) {
      setItems(preview);
      return;
    }
    let alive = true;
    // `fresh` skips the minute-long cache, right after a super admin saves.
    const load = (fresh = false) =>
      fetch(`/api/site-announcements?place=${place}${fresh ? `&fresh=${Date.now()}` : ""}`, fresh ? { cache: "no-store" } : undefined)
        .then((r) => (r.ok ? r.json() : []))
        .then((rows) => alive && Array.isArray(rows) && setItems(rows))
        .catch(() => {});
    const onChange = () => void load(true);
    void load();
    window.addEventListener(BAR_CHANGED, onChange);
    return () => {
      alive = false;
      window.removeEventListener(BAR_CHANGED, onChange);
    };
  }, [place, preview]);
  return items;
}

export default function AnnouncementBar({ place, variant = "bar", preview }: { place: BarPlace; variant?: "bar" | "card"; preview?: BarItem[] }) {
  const items = useBar(place, preview);
  const [hidden, setHidden] = useState<string | null>(hiddenThisLoad);
  const signature = items.map((i) => `${i.id}:${i.title}`).join("|");

  useEffect(() => {
    // A super admin who just changed the bar should see the result, even if
    // they had hidden it earlier.
    const onChange = () => {
      hiddenThisLoad = null;
      setHidden(null);
    };
    window.addEventListener(BAR_CHANGED, onChange);
    return () => window.removeEventListener(BAR_CHANGED, onChange);
  }, []);

  const showBar = variant === "bar" && items.length > 0 && (preview || hidden !== signature);

  // On the website the header grows by the bar's height; pages pad by it already.
  useEffect(() => {
    if (place !== "website" || preview) return;
    document.documentElement.classList.toggle("kz-announce", Boolean(showBar));
    return () => document.documentElement.classList.remove("kz-announce");
  }, [place, preview, showBar]);

  if (!items.length) return null;

  if (variant === "card") {
    return (
      <div className="space-y-3">
        {items.map((item) => {
          const look = LOOK[item.theme];
          return (
            <section key={item.id} aria-label={item.title} className="relative overflow-hidden px-6 py-6 sm:px-8 sm:py-7" style={{ background: look.ground, color: look.ink }}>
              <Art theme={item.theme} size="card" />
              <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <h2 className={`${lilita.className} text-[clamp(1.6rem,3.4vw,2.4rem)] uppercase leading-none tracking-[0.02em]`} style={{ color: item.theme === "sky" ? "#0e7bbf" : look.ink }}>
                    {item.title}
                  </h2>
                  {item.message && <p className="mt-2 max-w-xl text-[1rem] font-medium leading-snug">{item.message}</p>}
                </div>
                {item.linkUrl && (
                  <Go
                    item={item}
                    className={`${lilita.className} inline-flex h-12 shrink-0 items-center gap-2 self-start rounded-full px-6 text-[1rem] uppercase tracking-[0.04em] transition-transform duration-300 hover:-translate-y-0.5 sm:self-center`}
                    style={{ background: look.button, color: look.buttonInk }}
                  >
                    {item.linkLabel || "Find out more"} <ArrowRight size={18} aria-hidden="true" />
                  </Go>
                )}
              </div>
              <span aria-hidden="true" className="absolute right-6 top-3 text-[1rem]" style={{ color: look.star[0] }}>★</span>
              <span aria-hidden="true" className="absolute bottom-3 right-1/3 text-[0.8rem]" style={{ color: look.star[1] }}>✦</span>
            </section>
          );
        })}
      </div>
    );
  }

  if (!showBar) return null;

  const look = LOOK[items[0].theme];
  // Enough copies that the strip never runs out, then the same again for a seamless loop.
  const copies = Math.max(2, Math.ceil(6 / items.length));
  const run = Array.from({ length: copies }, () => items).flat();
  const seconds = run.length * 9;

  return (
    <div role="region" aria-label="Announcements" className="kz-bar kz-font relative h-10 overflow-hidden" style={{ background: look.ground, color: look.ink }}>
      <style>{`
        @keyframes kz-bar-run { to { transform: translateX(-50%); } }
        .kz-bar-track { animation: kz-bar-run var(--s) linear infinite; }
        .kz-bar:focus-within .kz-bar-track { animation-play-state: paused; }
        @media (prefers-reduced-motion: reduce) { .kz-bar-track { animation: none; } }
      `}</style>
      <div className="kz-bar-track flex h-full w-max items-center" style={{ ["--s" as string]: `${seconds}s` }}>
        {[0, 1].map((half) =>
          run.map((item, i) => <Piece key={`${half}-${i}`} item={item} hidden={half > 0 || i >= items.length} />)
        )}
      </div>
      {!preview && (
        <button
          type="button"
          onClick={() => {
            hiddenThisLoad = signature;
            setHidden(signature);
          }}
          aria-label="Hide announcements"
          className="absolute right-0 top-0 grid h-10 w-10 place-items-center"
          style={{ background: `linear-gradient(90deg, transparent, ${items[0].theme === "sky" ? "#86cdf6" : items[0].theme === "festive" ? "#a50d26" : "#1c130c"} 40%)` }}
        >
          <X size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

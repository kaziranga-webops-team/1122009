"use client";

import { useEffect, useState } from "react";
import { ArrowRight, X } from "lucide-react";
import { BAR_CHANGED, type BarItem, type BarPlace } from "@/lib/content/announcementBar";
import { BarTrail, Star } from "./Art";
import { Go } from "./Go";
import { LOOK, lilita } from "./looks";
import { SkyCard } from "./SkyCard";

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

/** Hidden with × for this page load only: client-side page changes keep it hidden, a refresh brings it back. */
let hiddenThisLoad: string | null = null;

/** One announcement in the strip, all of it one link: the ribbon, the line, a pill that says where it goes. */
function Piece({ item, hidden }: { item: BarItem; hidden?: boolean }) {
  const look = LOOK[item.theme];
  return (
    <Go
      item={item}
      hidden={hidden}
      tabIndex={hidden ? -1 : undefined}
      label={item.linkUrl ? `${item.title}. ${item.message} ${item.linkLabel || "Find out more"}` : undefined}
      className="group/piece flex h-full shrink-0 items-center gap-3 pl-6 pr-4 outline-none focus-visible:underline"
    >
      <span
        className={`${lilita.className} -rotate-[1.5deg] px-2.5 py-[3px] text-[0.82rem] uppercase leading-none tracking-[0.05em] shadow-[0_2px_0_rgba(11,61,99,0.18)]`}
        style={{ background: look.ribbon, color: look.ribbonInk }}
      >
        {item.title}
      </span>
      {item.theme === "sky" && <BarTrail />}
      {item.message && <span className="text-[0.88rem] font-semibold">{item.message}</span>}
      {item.linkUrl && (
        <span
          className="inline-flex h-7 items-center gap-1 rounded-full px-3 text-[0.8rem] font-bold shadow-[0_1px_2px_rgba(11,61,99,0.2)] transition-transform duration-200 group-hover/piece:translate-x-0.5"
          style={{ background: look.button, color: look.buttonInk }}
        >
          {item.linkLabel || "Find out more"} <ArrowRight size={13} aria-hidden="true" />
        </span>
      )}
      {/* Between announcements: a yellow and a pink star, like theirs. */}
      <span aria-hidden="true" className="flex items-center gap-1.5 pl-3">
        <Star color={look.star[0]} className="h-3.5 w-3.5 rotate-12" />
        <Star color={look.star[1]} className="h-2.5 w-2.5 -rotate-12" />
      </span>
    </Go>
  );
}

/** What is showing in a place now, from the server (cached for a minute there). */
function useBar(place: BarPlace, preview?: BarItem[], initial?: BarItem[]) {
  const [items, setItems] = useState<BarItem[]>(preview ?? initial ?? []);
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

export default function AnnouncementBar({ place, variant = "bar", preview, initial }: { place: BarPlace; variant?: "bar" | "card"; preview?: BarItem[]; /** Already read on the server, so nothing jumps when it arrives. */ initial?: BarItem[] }) {
  const items = useBar(place, preview, initial);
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
          if (item.theme === "sky") return <SkyCard key={item.id} item={item} />;
          const look = LOOK[item.theme];
          return (
            <section key={item.id} aria-label={item.title} className="relative overflow-hidden rounded-[22px] px-6 py-6 sm:px-8 sm:py-7" style={{ background: look.ground, color: look.ink }}>
              <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <h2 className={`${lilita.className} text-[clamp(1.6rem,3.4vw,2.4rem)] uppercase leading-none tracking-[0.02em]`} style={{ color: look.ink }}>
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
              <Star color={look.star[0]} className="absolute right-6 top-3 h-4 w-4" />
              <Star color={look.star[1]} className="absolute bottom-3 right-1/3 h-3 w-3" />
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
          style={{ background: `linear-gradient(90deg, transparent, ${look.edge} 40%)` }}
        >
          <X size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

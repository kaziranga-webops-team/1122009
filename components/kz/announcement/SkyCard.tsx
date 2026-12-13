import { ArrowRight } from "lucide-react";
import type { BarItem } from "@/lib/content/announcementBar";
import { CardFlight, Star } from "./Art";
import { Go } from "./Go";
import { SKY_FALLBACK, lilita, skyPhoto } from "./looks";

/*
 * The "sky" announcement as a card (Events page): a window into Margazhi's
 * own sky. Their photograph of clouds, a soft glow behind the words, the
 * title in their chunky blue face with a darker blue drop, and the link as
 * their yellow "coming soon" tag. Their flight path and stars sit on the
 * right; the plane drifts (still for anyone who asks for reduced motion).
 */
export function SkyCard({ item }: { item: BarItem }) {
  return (
    <section
      aria-label={item.title}
      className="relative isolate overflow-hidden rounded-[22px] shadow-[0_18px_40px_-28px_rgba(11,61,99,0.55)]"
      style={{ background: `${skyPhoto(1800)} 50% 42% / cover, ${SKY_FALLBACK}` }}
    >
      <style>{`
        @keyframes kz-plane-drift { 0%, 100% { transform: translate(0, 0); } 50% { transform: translate(-4px, 5px); } }
        .kz-plane-drift { animation: kz-plane-drift 4.5s ease-in-out infinite; transform-box: fill-box; }
        @media (prefers-reduced-motion: reduce) { .kz-plane-drift { animation: none; } }
      `}</style>

      {/* Light behind the words, so they read on any part of the sky. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10"
        style={{ background: "radial-gradient(70% 110% at 18% 55%, rgba(255,255,255,0.62), rgba(255,255,255,0.18) 55%, rgba(255,255,255,0) 80%)" }}
      />

      <CardFlight className="absolute -right-6 -top-3 hidden h-36 w-[22rem] md:block" />
      <CardFlight className="absolute -right-10 -top-6 h-24 w-56 opacity-80 md:hidden" />
      <Star color="#f5c518" className="absolute left-[46%] top-5 hidden h-5 w-5 rotate-12 md:block" />
      <Star color="#f06aa8" className="absolute bottom-6 right-[34%] hidden h-4 w-4 -rotate-6 md:block" />
      <Star color="#f06aa8" className="absolute right-24 top-5 h-3.5 w-3.5 -rotate-6 md:hidden" />
      <Star color="#ffffff" outline className="absolute bottom-10 right-8 h-6 w-6 rotate-6" />
      <Star color="#f5c518" className="absolute right-[18%] top-[58%] hidden h-3.5 w-3.5 md:block" />

      <div className="relative grid gap-6 px-6 pb-8 pt-9 sm:px-10 sm:pb-10 sm:pt-11 md:grid-cols-[minmax(0,1fr)_auto] md:items-end md:gap-10">
        <div className="min-w-0">
          <h2
            className={`${lilita.className} max-w-[16ch] text-[clamp(2.1rem,4.6vw,3.75rem)] uppercase leading-[0.95] [text-wrap:balance] tracking-[0.01em] text-[#1683d8]`}
            style={{ textShadow: "0 3px 0 #0b5a9c, 0 10px 22px rgba(11,90,156,0.22)" }}
          >
            {item.title}
          </h2>
          {item.message && (
            <p className="mt-4 max-w-[38ch] text-[1.05rem] font-semibold leading-snug text-[#0b3d63]">{item.message}</p>
          )}
        </div>

        {item.linkUrl && (
          <Go
            item={item}
            className={`${lilita.className} group inline-flex h-12 items-center gap-2 justify-self-start px-6 text-[1.05rem] uppercase tracking-[0.06em] text-[#1683d8] shadow-[0_3px_0_rgba(11,61,99,0.22)] transition-transform duration-200 [transform:rotate(-2deg)] hover:[transform:rotate(0deg)_translateY(-2px)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0b3d63] md:mb-1`}
            style={{ background: "#fdec94" }}
          >
            {item.linkLabel || "Find out more"}
            <ArrowRight size={18} aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-0.5" />
          </Go>
        )}
      </div>
    </section>
  );
}

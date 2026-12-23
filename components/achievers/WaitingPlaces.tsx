"use client";

import Link from "next/link";
import { useRef } from "react";
import RailArrows from "@/components/kz/RailArrows";
import { FESTIVALS } from "@/lib/achievers/achievers";

/**
 * The page before anyone is on it: a place kept for each festival, the size
 * its photos will be, and who to tell if you won. It goes away by itself when
 * the first winner is added in the portal.
 */
export default function WaitingPlaces() {
  const rail = useRef<HTMLUListElement>(null);
  return (
    <section aria-labelledby="waiting" className="bg-[#0f4a39] text-[#f5e9cf]">
      <div className="mx-auto grid max-w-[90rem] gap-x-14 gap-y-9 px-5 py-12 sm:px-8 md:px-12 md:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.9fr)] lg:items-center">
        <div>
          <h2 id="waiting" className="kz-h2 text-[#f0c65c]">
            The first names go up soon
          </h2>
          <p className="kz-lead mt-4 max-w-xl">Our winners from Paradox, Margazhi and Savan will be here, each with a photo, their name and their event.</p>
          <p className="kz-lead mt-4 max-w-xl">Did you win at one of them? Let the council know, so your photo goes up too.</p>
          <Link href="/council" className="kz-btn kz-focus mt-7 bg-[#f5e9cf] text-[#1c130c]">
            Find the council
          </Link>
        </div>
        <div className="min-w-0">
          <ul
            ref={rail}
            aria-label="Festivals"
            className="no-scrollbar -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-3.5 overflow-x-auto overscroll-x-contain px-5 pb-6 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-5 sm:overflow-visible sm:p-0"
          >
            {FESTIVALS.map((f) => (
              <li
                key={f}
                className="kz-serif grid aspect-[4/5] w-[min(62vw,16rem)] shrink-0 snap-start place-items-center rounded-[14px] bg-[radial-gradient(85%_70%_at_50%_32%,#1d6a53,#145341)] text-[clamp(1.7rem,2.6vw,2.4rem)] text-[#f5e9cf] shadow-[0_26px_40px_-24px_rgba(4,16,10,0.8)] sm:w-auto"
              >
                {f}
              </li>
            ))}
          </ul>
          <RailArrows rail={rail} tone="color" />
        </div>
      </div>
    </section>
  );
}

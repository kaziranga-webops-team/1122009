"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { FeedSheet, FeedTicket, ResultsBoard } from "@/components/home/lately/cards";
import type { Item } from "@/components/home/lately/feed";
import { SectionHead } from "@/components/home/sections";
import RailArrows from "@/components/kz/RailArrows";

/**
 * What has been happening: events, sessions and results in one row, newest
 * first, starting at the page's own margin and running off the right edge.
 * Swipe it, or use the arrows under it. The row comes with the page.
 */
export default function KzEvents({ items }: { items: Item[] }) {
  const rail = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState<Item | null>(null);
  const edge = "px-5 sm:px-8 md:px-12 min-[90rem]:px-[calc((100vw-90rem)/2+3rem)]";
  const all = (
    <Link href="/events" className="kz-btn kz-btn--red kz-focus group shrink-0 max-sm:px-4">
      All events <ArrowRight size={18} className="max-sm:hidden transition-transform duration-300 group-hover:translate-x-1" />
    </Link>
  );

  return (
    <section id="events" className="kz-font overflow-x-clip bg-[#f5e9cf] pb-16 text-[#1c130c] md:pb-24">
      <SectionHead title={["Lately in", "the house"]} intro="Events, sessions and results from across the house, newest first." />
      {items.length > 0 ? (
        <>
          <ul
            ref={rail}
            aria-label="Lately in the house"
            className={`no-scrollbar flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto overscroll-x-contain pb-7 pt-2 sm:scroll-px-8 md:scroll-px-12 md:gap-6 min-[90rem]:scroll-px-[calc((100vw-90rem)/2+3rem)] ${edge}`}
          >
            {items.map((item) => (
              <li key={item.key} className="flex w-[min(80vw,19rem)] shrink-0 snap-start md:w-[21rem] [&>*]:w-full">
                {item.kind === "results" ? <ResultsBoard item={item} /> : <FeedTicket item={item} onOpen={setOpen} />}
              </li>
            ))}
          </ul>
          <RailArrows rail={rail} className={edge}>
            {all}
          </RailArrows>
        </>
      ) : (
        <div className={edge}>{all}</div>
      )}

      <AnimatePresence>{open && <FeedSheet key="sheet" item={open} onClose={() => setOpen(null)} />}</AnimatePresence>
    </section>
  );
}

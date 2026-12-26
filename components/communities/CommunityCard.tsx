"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import CommunityMotif from "@/components/communities/CommunityMotif";
import { logoFor } from "@/lib/communities/communities";
import type { ShownCommunity } from "@/lib/portal/communityPages";

/** Its logo once there is one, otherwise its icon drawn large. */
function Emblem({ c }: { c: ShownCommunity }) {
  const logo = logoFor(c);
  const [missing, setMissing] = useState(!logo);
  const size = "h-14 w-14 sm:h-[5.5rem] sm:w-[5.5rem]";
  if (missing) return <c.Icon aria-hidden="true" strokeWidth={1.25} className={size} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={logo} alt="" width={88} height={88} loading="lazy" decoding="async" onError={() => setMissing(true)} className={`${size} object-contain`} />;
}

/**
 * A community as a small poster in its own colour: its emblem large, its own
 * drawing (code, circuits, a chessboard…) fading in from the top right, and
 * its name at the foot. The whole card opens its page. Under the pointer only
 * the emblem stirs. Two across on a phone, where the sentence is left out.
 */
export default function CommunityCard({ c, events }: { c: ShownCommunity; events: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.li
      layout={!reduce}
      initial={reduce ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.12 } }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="group relative flex min-h-[12.5rem] flex-col justify-between gap-5 overflow-hidden rounded-[14px] p-4 sm:min-h-[19rem] sm:p-6"
      style={{ background: c.bg, color: c.ink }}
    >
      <div aria-hidden="true" className="absolute inset-0 [mask-image:linear-gradient(215deg,#000_10%,transparent_62%)]">
        <CommunityMotif slug={c.slug} className="opacity-[0.26]" />
      </div>

      <div className="relative flex items-start justify-between gap-3">
        <span className="-ml-1 origin-bottom-left transition-transform duration-500 [transition-timing-function:cubic-bezier(0.34,1.5,0.64,1)] group-focus-within:-rotate-6 group-focus-within:scale-110 group-hover:-rotate-6 group-hover:scale-110 motion-reduce:transition-none">
          <Emblem c={c} />
        </span>
        {events > 0 && (
          <span className="whitespace-nowrap rounded-[6px] px-2 py-1 text-[0.8rem] font-semibold leading-none sm:text-[0.88rem]" style={{ background: c.ink, color: c.bg }}>
            {events === 1 ? "1 event" : `${events} events`}
          </span>
        )}
      </div>

      <div className="relative">
        <h3 className="kz-serif text-[1.2rem] leading-[1.1] sm:text-[1.85rem]">
          {/* its overlay makes the whole card the link */}
          <Link href={`/communities/${c.slug}`} className="after:absolute after:-inset-[100rem] after:z-[1] focus-visible:underline focus-visible:outline-none">
            {c.name}
          </Link>
        </h3>
        <p className="mt-1 text-[0.88rem] font-semibold leading-snug sm:text-[1rem]">{c.focus}</p>
        <p className="mt-2 hidden text-[0.98rem] leading-snug opacity-90 sm:line-clamp-3">{c.line}</p>
      </div>
    </motion.li>
  );
}

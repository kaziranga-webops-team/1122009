"use client";

import { useRef } from "react";
import PortraitCard from "@/components/council/council-page/PortraitCard";
import type { Person } from "@/components/council/council-page/types";
import { podiumOf } from "@/components/council/council-page/utils";
import RailArrows from "@/components/kz/RailArrows";

/**
 * The upper council. On a laptop the Secretary stands in the middle, largest,
 * with the Deputy Secretary and Web Admin either side; on a phone they are one
 * swipe row of large posters, the Secretary first, with arrows under it.
 */
export default function LeadershipPodium({ people, eager = true }: { people: Person[]; eager?: boolean }) {
  const rail = useRef<HTMLUListElement>(null);
  const { secretary, deputy, web, rest } = podiumOf(people);
  const three = !!(secretary && deputy && web) && !rest.length;
  const place = (p: Person) => (three ? (p === secretary ? "sm:order-2" : p === deputy ? "sm:order-1" : "sm:order-3") : "");
  return (
    <>
    <ul
      ref={rail}
      aria-label="Upper council"
      className={`no-scrollbar -mx-5 flex snap-x snap-mandatory scroll-px-5 items-end gap-3.5 overflow-x-auto overscroll-x-contain px-5 pb-2 max-sm:[&>li]:w-[min(76vw,19rem)] max-sm:[&>li]:shrink-0 max-sm:[&>li]:snap-start sm:mx-0 sm:grid sm:items-end sm:gap-6 lg:gap-9 sm:overflow-visible sm:p-0 ${
        three ? "sm:grid-cols-[1fr_1.18fr_1fr]" : "sm:grid-cols-3"
      }`}
    >
      {[secretary, deputy, web, ...rest].filter((p) => !!p).map((p) => (
        <li key={p.id} className={place(p)}>
          <PortraitCard p={p} eager={eager} size={p === secretary ? "lg" : "md"} />
        </li>
      ))}
    </ul>
    <RailArrows rail={rail} tone="color" className="mt-5" />
    </>
  );
}

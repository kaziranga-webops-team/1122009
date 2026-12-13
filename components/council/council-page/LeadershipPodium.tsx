"use client";

import { Burst } from "@/components/kz/Motifs";
import HoverCue from "@/components/council/council-page/HoverCue";
import OpenButton from "@/components/council/council-page/OpenButton";
import Poster from "@/components/council/council-page/Poster";
import type { Person } from "@/components/council/council-page/types";

/**
 * Upper council: a tall framed portrait, name and role printed over its foot
 * like a film poster. The Secretary's is the larger one, raised in the middle
 * over a slow sunburst.
 */
function LeadCard({ p, feature = false }: { p: Person; feature?: boolean }) {
  return (
    <div className={`group relative mx-auto w-full cursor-pointer text-center ${feature ? "max-w-[21rem]" : "max-w-[17.5rem]"}`}>
      <div className="relative">
        {feature && <Burst className="absolute -inset-[16%] h-[132%] w-[132%] opacity-80 transition-transform duration-[1.6s] group-hover:rotate-[20deg]" rays={30} />}
        <div className="relative transition-transform duration-500 group-hover:-translate-y-1.5">
          <Poster p={p} sizeText={feature ? "text-[6rem]" : "text-[5rem]"} rounded="" className="shadow-[0_34px_60px_-30px_rgba(5,10,40,0.9)]" />
          <HoverCue />
        </div>
      </div>
      <h3 className={`kz-serif mt-6 leading-[1.05] text-[#f5e9cf] ${feature ? "text-[clamp(1.9rem,2.6vw,2.4rem)]" : "text-[clamp(1.5rem,2vw,1.85rem)]"}`}>
        <OpenButton p={p} />
      </h3>
      <p className={`mt-1.5 font-semibold text-[#f6b51e] ${feature ? "text-[1.05rem]" : "text-[0.95rem]"}`}>{p.role}</p>
    </div>
  );
}

/** House leadership in podium order: the Secretary in the middle, raised; Deputy Secretary and Web Admin either side. */
export default function LeadershipPodium({ people }: { people: Person[] }) {
  const has = (p: Person, w: string) => p.role.toLowerCase().replace(/secratary/g, "secretary").includes(w);
  const secretary = people.find((p) => has(p, "secretary") && !has(p, "deputy"));
  const deputy = people.find((p) => has(p, "deputy"));
  const web = people.find((p) => has(p, "web"));
  const rest = people.filter((p) => p !== secretary && p !== deputy && p !== web);
  return (
    <>
      <ul className="grid grid-cols-1 items-start gap-x-8 gap-y-12 pt-8 md:grid-cols-3">
        {secretary && (
          <li className="md:order-2">
            <LeadCard p={secretary} feature />
          </li>
        )}
        {deputy && (
          <li className="md:order-1 md:mt-24">
            <LeadCard p={deputy} />
          </li>
        )}
        {web && (
          <li className="md:order-3 md:mt-24">
            <LeadCard p={web} />
          </li>
        )}
      </ul>
      {rest.length > 0 && (
        <ul className="mt-12 grid grid-cols-1 gap-x-8 gap-y-12 min-[520px]:grid-cols-2 lg:grid-cols-3">
          {rest.map((p) => (
            <li key={p.id}>
              <LeadCard p={p} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

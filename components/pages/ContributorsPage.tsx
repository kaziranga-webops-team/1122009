"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import KzHeader from "@/components/kz/KzHeader";
import KzFooter from "@/components/kz/KzFooter";
import PageHero from "@/components/kz/PageHero";
import { loadFeed } from "@/lib/feeds";
import { tenureLabel } from "@/lib/council";
import type { Contributor } from "@/lib/portal/contributors";

/** Initials sit on these when there is no photo, in turn. */
const GROUNDS = ["#c8102e", "#0f5e48", "#2343b8", "#e2387a", "#9c5d14", "#f08a24"];

/**
 * A toran: the marigold-and-mango-leaf garland hung over Indian doorways to
 * welcome people in. Strung once across the page, swag by swag.
 */
function Toran() {
  const swags = 9;
  const w = 1200;
  const step = w / swags;
  return (
    <svg aria-hidden="true" viewBox={`0 0 ${w} 120`} preserveAspectRatio="none" className="block h-[72px] w-full md:h-[96px]">
      <path d={Array.from({ length: swags }, (_, i) => `${i ? "" : "M0 8 "}Q${i * step + step / 2} 70 ${(i + 1) * step} 8`).join(" ")} fill="none" stroke="#7a3d06" strokeWidth="2" />
      {Array.from({ length: swags }, (_, i) => {
        const cx = i * step + step / 2;
        return (
          <g key={i}>
            {/* blossoms along the swag */}
            {[-0.32, -0.16, 0, 0.16, 0.32].map((t, j) => {
              const x = cx + t * step;
              const y = 8 + (1 - (2 * t) ** 2) * 31;
              return <circle key={j} cx={x} cy={y} r={j === 2 ? 9 : 7} fill={j % 2 ? "#f6b51e" : "#f08a24"} stroke="#c8102e" strokeOpacity="0.35" />;
            })}
            {/* a mango leaf and a hanging marigold at the low point */}
            <path d={`M${cx - 8} 46 q8 30 0 46 q-8 -16 0 -46z`} fill="#0f5e48" transform={`rotate(-14 ${cx} 46)`} />
            <path d={`M${cx + 8} 46 q8 30 0 46 q-8 -16 0 -46z`} fill="#0a3b2f" transform={`rotate(14 ${cx} 46)`} />
            <circle cx={cx} cy={100} r="9" fill="#f6b51e" stroke="#c8102e" strokeOpacity="0.4" />
          </g>
        );
      })}
    </svg>
  );
}

function Card({ c, i }: { c: Contributor; i: number }) {
  const [broken, setBroken] = useState(false);
  return (
    <li
      className="flex flex-col items-center rounded-[16px] border border-[#1c130c]/[0.08] bg-[#fffdf8] px-5 pb-6 pt-7 text-center shadow-[0_10px_24px_-18px_rgba(28,19,12,0.45)]"
      style={{ rotate: `${(i % 3) - 1}deg` }}
    >
      <span className="grid h-24 w-24 place-items-center overflow-hidden rounded-full text-[#fffaf0] shadow-[0_0_0_4px_#fffdf8,0_0_0_6px_#f6b51e]" style={{ background: GROUNDS[i % GROUNDS.length] }}>
        {c.photo && !broken ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={c.photo} alt={c.name} loading="lazy" className="h-full w-full object-cover" onError={() => setBroken(true)} />
        ) : (
          <span className="kz-serif text-[2.2rem] leading-none">{c.name.charAt(0)}</span>
        )}
      </span>
      <h3 className="kz-serif mt-5 text-[1.45rem] leading-tight">{c.name}</h3>
      <p className="mt-2 text-[0.98rem] leading-relaxed text-[#4a3a29]">{c.contribution}</p>
    </li>
  );
}

/** Contributors: members who help the house from outside the council. */
export default function ContributorsPage() {
  const [list, setList] = useState<Contributor[] | null>(null);
  useEffect(() => {
    void loadFeed<Contributor[]>("/api/contributors").then((d) => setList(d ?? []));
  }, []);

  const years = useMemo(() => {
    const m = new Map<string, Contributor[]>();
    for (const c of list ?? []) m.set(c.tenure || "", [...(m.get(c.tenure || "") ?? []), c]);
    return Array.from(m.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [list]);

  let n = 0;
  return (
    <div className="kz-font kz-paper min-h-screen bg-[#f5e9cf] text-[#1c130c] selection:bg-[#c8102e]/20">
      <KzHeader />
      <main>
        <PageHero
          ground="marigold"
          title={["Thank you,", "contributors"]}
          intro="They aren't on the council, but the house is better for them: they show up for every event, win our flagship events, guide juniors and take sessions when we need them."
        />
        <Toran />

        <div className="mx-auto max-w-[80rem] px-5 pb-24 pt-10 sm:px-8 md:px-12">
          {list === null ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4" aria-hidden>
              {Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="h-64 animate-pulse rounded-[16px] bg-[#ebd9b2]" />
              ))}
            </div>
          ) : list.length === 0 ? (
            <div className="mx-auto max-w-xl py-10 text-center">
              <h2 className="kz-serif text-[1.8rem]">The first names go up soon</h2>
              <p className="mt-3 text-[1.02rem] text-[#5e4a35]">
                Know someone who keeps showing up for the house, guiding people or taking sessions? Tell your <Link href="/council" className="font-semibold underline underline-offset-4">regional coordinator</Link>.
              </p>
            </div>
          ) : (
            <div className="space-y-16">
              {years.map(([year, people]) => (
                <section key={year || "other"} aria-labelledby={`y-${year}`}>
                  {year && (
                    <h2 id={`y-${year}`} className="kz-serif mb-7 text-[clamp(1.6rem,2.6vw,2.2rem)]">
                      Council {tenureLabel(year)}
                    </h2>
                  )}
                  <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {people.map((c) => (
                      <Card key={c.id} c={c} i={n++} />
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </div>
      </main>
      <KzFooter />
    </div>
  );
}

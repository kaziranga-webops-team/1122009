"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import KzHeader from "@/components/kz/header/KzHeader";
import KzFooter from "@/components/kz/KzFooter";
import PageHero from "@/components/kz/PageHero";
import { loadFeed } from "@/lib/core/feeds";
import { tenureLabel } from "@/lib/council/council";
import type { Contributor } from "@/lib/portal/contributors";

/*
 * Contributors: members who help the house from outside the council.
 *
 * The page is the house's usual sheet: the paper opener, then the people on a
 * deep green ground in plain, square-cornered cards (photo, name, what they
 * did), then the kantha, a real 19th-century quilt from the Cleveland
 * Museum of Art's open collection (CC0). A kantha is layers of old cloth
 * stitched together by hand, often by many people, which is what this page
 * is about. No drawn ornament: the art is the real thing.
 */

/** The quilt beside "Many hands, one quilt" (public domain, CC0). */
const KANTHA = {
  src: "/images/heritage/kantha-east-bengal.webp",
  title: "Kantha (ceremonial quilt)",
  made: "1800s",
  where: "East Bengal",
  alt: "An embroidered quilt crowded with lotus wheels, paisleys, birds and animals in red, indigo and gold thread",
  source: "https://www.clevelandart.org/art/1960.274",
  credit: "Cleveland Museum of Art, Open Access (CC0)",
};

/** Initials sit on these when there is no photo, in turn. */
const GROUNDS = ["#c8102e", "#2343b8", "#9c5d14", "#e2387a", "#1c130c", "#f08a24"];

const WAYS = [
  { title: "There for every event", text: "They turn up, bring friends and make the house feel full." },
  { title: "Win our flagship events", text: "They compete for the house and bring the cup home." },
  { title: "Guide and teach", text: "They help juniors find their way and take sessions when we need them." },
];

function Card({ c, i }: { c: Contributor; i: number }) {
  const [broken, setBroken] = useState(false);
  const photo = c.photo && !broken;
  return (
    <li className="flex flex-col bg-[#fffaf0] text-[#1c130c] shadow-[0_14px_30px_-20px_rgba(0,0,0,0.6)]">
      <div className="relative aspect-[4/5] overflow-hidden" style={{ background: GROUNDS[i % GROUNDS.length] }}>
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={c.photo} alt={c.name} loading="lazy" className="h-full w-full object-cover" onError={() => setBroken(true)} />
        ) : (
          <span aria-hidden="true" className="kz-display absolute inset-0 grid place-items-center text-[5.5rem] leading-none text-[#fffaf0]/90">
            {c.name.trim().charAt(0)}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col px-5 pb-6 pt-5">
        <h3 className="kz-serif text-[1.4rem] leading-tight">{c.name}</h3>
        {c.contribution && <p className="mt-2 text-[0.98rem] leading-relaxed text-[#4a3a29]">{c.contribution}</p>}
      </div>
    </li>
  );
}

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

  const empty = list !== null && list.length === 0;
  let n = 0;

  return (
    <div className="kz-font kz-paper min-h-screen bg-[#f5e9cf] text-[#1c130c] selection:bg-[#c8102e]/20">
      <KzHeader />
      <main>
        <PageHero
          ground="marigold"
          title={["Thank you,", "contributors"]}
          intro="They aren't on the council, but the house is better for them: they show up for every event, win our flagship events, guide juniors and take sessions when we need them."
          aside={
            list && list.length > 0 ? (
              <p className="text-right">
                <span className="kz-display block text-[3.2rem] leading-none text-[#0f5e48]">{list.length}</span>
                <span className="text-[0.95rem] text-[#5e4a35]">{list.length === 1 ? "contributor" : "contributors"} so far</span>
              </p>
            ) : undefined
          }
        />

        {/* ── the people ── */}
        {!empty && (
          <section aria-label="Contributors" className="bg-[#0f5e48] text-[#f5e9cf]">
            <div className="mx-auto max-w-[90rem] px-5 py-14 sm:px-8 md:px-12 md:py-20">
              {list === null ? (
                <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" aria-hidden>
                  {Array.from({ length: 4 }, (_, i) => (
                    <li key={i} className="aspect-[4/6] animate-pulse bg-[#f5e9cf]/10" />
                  ))}
                </ul>
              ) : (
                <div className="space-y-16">
                  {years.map(([year, people]) => (
                    <section key={year || "other"} aria-labelledby={`y-${year || "other"}`}>
                      <h2 id={`y-${year || "other"}`} className="kz-display kz-offset mb-8 text-[clamp(1.9rem,3.4vw,2.8rem)] text-[#f6b51e]" style={{ ["--offset" as string]: "#0a3b2f" }}>
                        {year ? `Council ${tenureLabel(year)}` : "Contributors"}
                      </h2>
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
          </section>
        )}

        {/* ── many hands, one quilt ── */}
        <section aria-labelledby="many-hands" className="mx-auto max-w-[90rem] px-5 py-16 sm:px-8 md:px-12 md:py-24">
          <div className="grid items-center gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
            <figure>
              <div className="bg-[#fffaf0] p-3 shadow-[0_18px_40px_-24px_rgba(28,19,12,0.55)] sm:p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={KANTHA.src} alt={KANTHA.alt} width={1000} height={646} loading="lazy" className="block h-auto w-full" />
              </div>
              <figcaption className="mt-3 text-[0.88rem] leading-snug text-[#5e4a35]">
                {KANTHA.title}, {KANTHA.where}, {KANTHA.made}.{" "}
                <a href={KANTHA.source} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-[#1c130c]">
                  {KANTHA.credit}
                </a>
              </figcaption>
            </figure>

            <div>
              <h2 id="many-hands" className="kz-display kz-offset text-[clamp(2.2rem,4.6vw,3.8rem)] leading-[0.95]" style={{ ["--offset" as string]: "#e3a936" }}>
                {empty ? "The first names go up soon" : "Many hands, one quilt"}
              </h2>
              <p className="kz-lead mt-5 max-w-xl text-[#4a3a29]">
                A kantha is made from layers of old cloth, stitched together by hand, often by many people over a long time. The house is made the same way, {empty ? "and this page is for the people who keep stitching." : "and these are some of the hands."}
              </p>

              <ol className="mt-8 space-y-5">
                {WAYS.map((w, i) => (
                  <li key={w.title} className="grid grid-cols-[3rem_1fr] items-baseline gap-3 border-t border-[#1c130c]/15 pt-5">
                    <span className="kz-display text-[1.9rem] leading-none text-[#c8102e]">{i + 1}</span>
                    <span>
                      <span className="kz-serif block text-[1.3rem] leading-tight">{w.title}</span>
                      <span className="mt-1 block text-[1rem] leading-relaxed text-[#5e4a35]">{w.text}</span>
                    </span>
                  </li>
                ))}
              </ol>

              <div className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-3">
                <Link href="/council" className="kz-btn kz-btn--forest kz-focus group">
                  Tell your regional coordinator <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
                <p className="text-[0.98rem] text-[#5e4a35]">Know someone who should be here?</p>
              </div>
            </div>
          </div>
        </section>
      </main>
      <KzFooter />
    </div>
  );
}

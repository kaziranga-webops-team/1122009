"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import AskKaz from "@/components/home/AskKaz";
import RangoliLayer from "@/components/home/rangoli/RangoliLayer";

/*
 * The hero's picture: a postcard from the house, addressed to whoever is
 * reading.
 *
 *   - The picture side: the painting of Kaziranga's grassland as an old
 *     travel card, filling it to a narrow cream edge, with the place's name
 *     lettered on the picture itself. It opens the page about the forest.
 *   - The message side, laid over its corner: an old postcard, its paper
 *     yellowed and browner towards worn edges, with a slim airmail edge in
 *     the house's red and blue, and everything on it written in fountain-pen
 *     blue. No printed heading: the message is the first thing
 *     read. The house's rhino on the stamp, and today's
 *     postmark struck over its corner, in slightly worn ink.
 *
 * Kaz, who signs the card, has a secret: AskKaz.
 *
 * It arrives once (the two cards land, then the postmark is struck) and then
 * keeps still. Each card is its own size container and sizes its type in cqw,
 * a share of the card's width, so it reads the same on a phone and a laptop.
 */

const PAINTING = "/images/hero/kaziranga-day-1200.webp";
const PAINTING_SMALL = "/images/hero/kaziranga-day-760.webp";
const RHINO = "/images/hero/rhino.webp";
/** The rhino before a red sun: the house's own stamp. The owner chose it. */
const STAMP = { region: "other", value: "₹5" };
/** Kaziranga's post office, Bokakhat. */
const PIN = "785609";

/** The postcard's inks. */
const RED = "#c8102e";
const INK = "#1f3a8a";
/** The airmail edge: slanted red and blue dashes with paper between them. */
const AIRMAIL = `repeating-linear-gradient(-45deg, ${RED} 0 2.2cqw, transparent 2.2cqw 3.6cqw, ${INK} 3.6cqw 5.8cqw, transparent 5.8cqw 7.2cqw)`;
const POSTMARK = "#3a2a52";

/** Paper grain: fractal noise, tinted brown, laid over both cards. */
const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .42 0 0 0 0 .3 0 0 0 0 .14 0 0 0 .55 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

/** Years in a drawer: a few brown age spots, then paper that is palest in the middle and tea-brown at the rim. */
const OLD_PAPER = [
  "radial-gradient(circle at 91% 58%, rgba(134,84,30,0.3) 0 0.35cqw, transparent 0.75cqw)",
  "radial-gradient(circle at 5% 38%, rgba(134,84,30,0.32) 0 0.45cqw, transparent 0.95cqw)",
  "radial-gradient(circle at 47% 95%, rgba(134,84,30,0.28) 0 0.4cqw, transparent 0.85cqw)",
  "radial-gradient(circle at 57% 4%, rgba(134,84,30,0.24) 0 0.3cqw, transparent 0.7cqw)",
  "radial-gradient(18cqw 13cqw at 0% 100%, rgba(126,78,26,0.34), transparent)",
  "radial-gradient(22cqw 12cqw at 100% 0%, rgba(126,78,26,0.26), transparent)",
  "radial-gradient(75% 78% at 48% 46%, #f6e7c1 45%, #ecd5a0 80%, #d5b071 100%)",
].join(", ");

/** The card's outline, rubbed a little uneven by handling. Fixed numbers, so server and browser agree. */
const WORN_EDGE = (() => {
  const bite = [0, 3, 1, 5, 2, 0, 4, 1, 6, 2, 3, 0, 5, 1, 2, 4, 0, 3, 7, 1, 2, 5, 0, 2];
  const n = bite.length;
  const across = (i: number) => (i / n) * 100;
  const d = (i: number, k: number) => bite[(i * k) % n] * 0.075;
  const pts: [number, number][] = [
    ...bite.map((_, i): [number, number] => [i ? across(i) : 0.5, i ? d(i, 1) : 0.6]),
    ...bite.map((_, i): [number, number] => [i ? 100 - d(i, 5) : 99.4, i ? across(i) : 0.4]),
    ...bite.map((_, i): [number, number] => [i ? 100 - across(i) : 98.9, i ? 100 - d(i, 7) : 98.6]),
    ...bite.map((_, i): [number, number] => [i ? d(i, 11) : 0.4, i ? 100 - across(i) : 99.3]),
  ];
  return `polygon(${pts.map(([x, y]) => `${x.toFixed(2)}% ${y.toFixed(2)}%`).join(", ")})`;
})();

/** Shadows tinted with the cloth's own red, not grey: a near one and a far one. */
const LIFT = "0 1px 1px rgba(70,8,14,0.28), 0 22px 36px -18px rgba(70,8,14,0.7)";

const hand = "font-[family-name:var(--kz-f-display)]";
const printed = "font-[family-name:var(--kz-f-sign)]";

/** "04 DEC 26", as a postmark prints it. Client only: the server cannot know the reader's day. */
function useToday() {
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => {
    const d = new Date();
    const m = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"][d.getMonth()];
    setToday(`${String(d.getDate()).padStart(2, "0")} ${m} ${String(d.getFullYear()).slice(2)}`);
  }, []);
  return today;
}

export default function HeroPostcard({ className = "" }: { className?: string }) {
  const today = useToday();

  // Taller on a phone, where the message card is nearly full width: it must
  // land below the print's caption, not on it.
  // The × on the card puts the postcard aside to show the whole rangoli.
  // Nothing is remembered: a refresh, or the next visit, brings it back.
  const [aside, setAside] = useState(false);

  return (
    <div className={`relative ${className}`}>
      <div className="relative mx-auto aspect-[1/1.34] w-full max-w-[42rem] sm:aspect-[1/1.03]">
        {/* Behind the cards: the powder rangoli, which scatters under a hand. */}
        <RangoliLayer />

        {/* The two cards, lifted away together when put aside. The layer
            itself lets the pointer through, so the rangoli still scatters
            wherever it shows round the cards; only the cards (data-postcard)
            keep a hand off the powder. Above the flying grains (z 5, RangoliLayer),
            as cards lifted off the floor would be. */}
        <div
          className={`pointer-events-none absolute inset-0 z-[6] transition-[opacity,translate,scale,visibility] duration-500 ease-out motion-reduce:transition-none ${
            aside ? "invisible -translate-y-4 scale-[0.96] opacity-0" : "visible opacity-100"
          }`}
        >
          {/* ── The picture side ── */}
          <div data-postcard className="kz-paste pointer-events-auto absolute left-0 top-[3%] w-[84%] sm:w-[80%]" style={{ ["--rot" as string]: "-3deg", ["--delay" as string]: "0.05s" }}>
            <Link href="/kaziranga" aria-label="Kaziranga, Assam: about the forest our house is named after" className="kz-focus block transition-transform duration-300 ease-out hover:-translate-y-1 motion-reduce:transition-none">
              <figure className="relative bg-[#fff8e8] [container-type:inline-size]" style={{ padding: "2.2%", boxShadow: LIFT }}>
              <div className="relative overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={PAINTING}
                  srcSet={`${PAINTING_SMALL} 760w, ${PAINTING} 1200w`}
                  sizes="(max-width: 640px) 70vw, 540px"
                  alt="A painting of Kaziranga's grassland: one-horned rhinos grazing by a pool under a big tree, hills beyond"
                  className="block aspect-[8/5] w-full object-cover"
                  fetchPriority="high"
                />
                {/* Dusk in the lower corner, for the name to be read on. */}
                <span aria-hidden="true" className="absolute inset-0" style={{ background: "radial-gradient(75% 90% at 0% 100%, rgba(8,34,24,0.88), rgba(8,34,24,0.45) 45%, rgba(8,34,24,0) 75%)" }} />
                {/* the printer's fine line, just inside the picture */}
                <span aria-hidden="true" className="absolute" style={{ inset: "1.6cqw", border: "1px solid rgba(255,248,232,0.7)" }} />
                <figcaption className={`${hand} absolute leading-none text-[#fff8e8]`} style={{ left: "5cqw", bottom: "5cqw" }}>
                  <span className="block" style={{ fontSize: "7cqw" }}>
                    Kaziranga
                  </span>
                  <span className="block text-[#f6b51e]" style={{ fontSize: "4.4cqw", marginTop: "1.4cqw" }}>
                    Assam
                  </span>
                </figcaption>
              </div>
            </figure>
            </Link>
          </div>

          {/* ── The message side: an inland postcard ── */}
          <div data-postcard className="kz-paste pointer-events-auto absolute bottom-[1%] right-0 w-[94%] sm:w-[72%]" style={{ ["--rot" as string]: "3deg", ["--delay" as string]: "0.22s" }}>
            <div
              className="relative aspect-[7/5] [container-type:inline-size]"
            >
              <span aria-hidden="true" className="absolute inset-[0.8%]" style={{ boxShadow: LIFT }} />
              {/* The sheet, under the writing and the stamp, so their colours stay clean. */}
              <span aria-hidden="true" className="absolute inset-0" style={{ background: OLD_PAPER, clipPath: WORN_EDGE }}>
                <Grain />
                {/* a corner once bent and pressed flat again */}
                <span
                  className="absolute bottom-0 right-0"
                  style={{
                    width: "8cqw",
                    height: "7cqw",
                    background: "linear-gradient(to bottom right, transparent 49.4%, rgba(104,62,18,0.5) 50%, rgba(255,247,224,0.75) 52%, rgba(120,74,24,0.16) 55%)",
                  }}
                />
              </span>
              {/* the airmail edge: the stripes, with all but a slim band masked away; a little faded */}
              <span
                aria-hidden="true"
                className="absolute opacity-85"
                style={{
                  inset: "1.5cqw",
                  padding: "1.5cqw",
                  background: AIRMAIL,
                  mask: "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)",
                }}
              />
              <div className="absolute inset-0 grid grid-cols-[1.9fr_auto_1fr]" style={{ padding: "7.4cqw 7.2cqw 6.6cqw", columnGap: "3cqw" }}>
                {/* the message, by hand */}
                <div className="flex min-w-0 flex-col" style={{ color: INK }}>
                  <p className={`${hand} leading-[0.98]`} style={{ fontSize: "8.4cqw" }}>
                    One student
                    <br />
                    community
                  </p>
                  <p className={`${hand} leading-[1.32]`} style={{ fontSize: "3.9cqw", marginTop: "3cqw" }}>
                    We learn, make things and have a lot of fun together. Come and grow with us.
                  </p>
                  <AskKaz>
                    <span className={hand} style={{ fontSize: "4.4cqw" }}>
                      — Kaz
                    </span>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={RHINO} alt="" aria-hidden="true" className="h-auto" style={{ width: "20cqw", marginBottom: "-1cqw" }} />
                  </AskKaz>
                </div>

                {/* the printed fold */}
                <span aria-hidden="true" className="w-px" style={{ background: INK, opacity: 0.22 }} />

                {/* stamp and address */}
                <div className="relative flex min-w-0 flex-col">
                  <div className="relative ml-auto" style={{ width: "21cqw" }}>
                    <div className="kz-stamp" style={{ ["--perf" as string]: "3px", ["--stamp-bg" as string]: "#ffffff", filter: "drop-shadow(0 1px 2px rgba(60,20,10,0.35))", rotate: "2.5deg" }}>
                      <div className="relative overflow-hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={`/images/regions/${STAMP.region}-640.webp`} alt="" className="block aspect-[4/5] w-full object-cover" />
                        <span className={`${printed} pointer-events-none absolute text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.75)]`} style={{ fontSize: "3.4cqw", right: "1cqw", bottom: "0.6cqw" }}>
                          {STAMP.value}
                        </span>
                      </div>
                    </div>
                    {/* The postmark, struck after the cards land: half on the
                        stamp, half on the card, as a clerk's hand lands. */}
                    <div className="kz-strike pointer-events-none absolute" style={{ left: "-8cqw", bottom: "-6.5cqw", width: "17cqw", rotate: "-12deg" }}>
                      <Ring today={today} />
                    </div>
                  </div>

                  <div className="mt-auto">
                    <Line>To,</Line>
                    <Line>BS students,</Line>
                    <Line>all over India</Line>
                  </div>
                </div>
              </div>
            </div>
            <button
              type="button"
              aria-label="Hide the postcard"
              title="Hide the postcard"
              onClick={() => setAside(true)}
              className="kz-focus absolute -right-3 -top-3 grid h-11 w-11 place-items-center rounded-full"
            >
              <span className="grid h-8 w-8 place-items-center rounded-full bg-[#1c130c] text-[#f5e9cf] shadow-[0_4px_10px_-4px_rgba(28,19,12,0.7)] transition-transform duration-150 hover:scale-110">
                <X size={16} strokeWidth={2.5} aria-hidden="true" />
              </span>
            </button>
          </div>
        </div>
      </div>

    </div>
  );
}

/** A ruled address line with words written on it by hand. */
function Line({ children }: { children: React.ReactNode }) {
  return (
    <p
      className={`${hand} border-b leading-none`}
      style={{ borderColor: `${INK}38`, color: INK, fontSize: "3.9cqw", paddingTop: "2.2cqw", paddingBottom: "0.8cqw" }}
    >
      {children}
    </p>
  );
}

/** Paper grain over a card; multiply, so it darkens the paper and leaves the picture almost alone. */
function Grain() {
  return <span aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-40 mix-blend-multiply" style={{ backgroundImage: GRAIN }} />;
}

/**
 * The postmark: an Indian post office's round date stamp. Double ring, the
 * office round the top and the state round the foot, the reader's date across
 * the middle between two bars, the PIN under it. A noise mask wears the ink
 * the way a rubber stamp never prints evenly.
 */
function Ring({ today }: { today: string | null }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 120 120" className="relative block w-full overflow-visible">
      <defs>
        <path id="hp-top" d="M22 60a38 38 0 0 1 76 0" />
        <path id="hp-bot" d="M14 60a46 46 0 0 0 92 0" />
        <filter id="hp-worn" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="11" />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -2.6 0 0 0 2.15" />
          <feComposite in="SourceGraphic" operator="in" />
        </filter>
      </defs>
      <g filter="url(#hp-worn)" opacity={0.82}>
        <g fill="none" stroke={POSTMARK}>
          <circle cx="60" cy="60" r="56" strokeWidth="2.6" />
          <circle cx="60" cy="60" r="51.5" strokeWidth="1.1" />
          <path d="M28 49h64M28 72h64" strokeWidth="1.6" />
        </g>
        <g fill={POSTMARK} style={{ font: "10.5px var(--kz-f-sign)", letterSpacing: "0.14em" }}>
          <text>
            <textPath href="#hp-top" startOffset="50%" textAnchor="middle">
              KAZIRANGA H.O.
            </textPath>
          </text>
          <text>
            <textPath href="#hp-bot" startOffset="50%" textAnchor="middle">
              ASSAM
            </textPath>
          </text>
          <text x="60" y="65" textAnchor="middle" style={{ font: "12.5px var(--kz-f-sign)", letterSpacing: "0.06em" }}>
            {today ?? "WELCOME"}
          </text>
          <text x="60" y="86" textAnchor="middle" style={{ font: "8.5px var(--kz-f-sign)", letterSpacing: "0.16em" }}>
            {PIN}
          </text>
        </g>
      </g>
    </svg>
  );
}

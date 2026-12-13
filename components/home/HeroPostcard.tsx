"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import RangoliLayer from "@/components/home/rangoli/RangoliLayer";

/*
 * The hero's picture: a postcard from the house, addressed to whoever is
 * reading.
 *
 *   - The picture side: the painting of Kaziranga's grassland as a photo
 *     print, held to the cloth by a strip of gamosa tape, captioned by hand.
 *   - The message side, laid over its corner: an Indian inland postcard —
 *     buff paper with its printing in postal red-brown (header, stamp box,
 *     address lines, PIN boxes) and everything written on it in fountain-pen
 *     blue. Two stamps from cities the house meets in, and today's postmark
 *     struck over the first one's corner: a round date stamp as an Indian post
 *     office prints it, double ring and date, in slightly worn ink.
 *
 * It arrives once (the two cards land, then the postmark is struck) and then
 * keeps still. Each card is its own size container and sizes its type in cqw,
 * a share of the card's width, so it reads the same on a phone and a laptop.
 */

const PAINTING = "/images/hero/kaziranga-day-1200.webp";
const RHINO = "/images/hero/rhino.webp";
const STAMPS = [
  { region: "chennai", value: "₹5", tilt: -3 },
  { region: "kolkata", value: "₹3", tilt: 2.5 },
] as const;
/** Kaziranga's post office, Bokakhat. */
const PIN = "785609";

/** The postcard's paper and its two inks. */
const BUFF = "#f1dda4";
const PRINT = "#9b3a1e";
const INK = "#1f3a8a";
const POSTMARK = "#3a2a52";

/** Paper grain: fractal noise, tinted brown, laid over both cards. */
const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .42 0 0 0 0 .3 0 0 0 0 .14 0 0 0 .55 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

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
      <div className="relative mx-auto aspect-[1/1.24] w-full max-w-[42rem] sm:aspect-[1/0.98]">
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
          <div data-postcard className="kz-paste pointer-events-auto absolute left-0 top-[3%] w-[84%] sm:w-[80%]" style={{ ["--rot" as string]: "-4deg", ["--delay" as string]: "0.05s" }}>
            <figure className="relative bg-[#fffaf0] [container-type:inline-size]" style={{ padding: "2.8cqw 2.8cqw 0", boxShadow: LIFT }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={PAINTING}
                alt="A painting of Kaziranga's grassland: one-horned rhinos grazing by a pool under a big tree, hills beyond"
                className="block aspect-[16/9] w-full object-cover"
                fetchPriority="high"
              />
              <figcaption className={hand} style={{ color: INK, padding: "1.9cqw 0.6cqw 2.4cqw", fontSize: "4cqw", lineHeight: 1 }}>
                Kaziranga, Assam
              </figcaption>
              <Grain />
              <GamosaTape />
            </figure>
          </div>

          {/* ── The message side: an inland postcard ── */}
          <div data-postcard className="kz-paste pointer-events-auto absolute bottom-[1%] right-0 w-[90%] sm:w-[70%]" style={{ ["--rot" as string]: "3deg", ["--delay" as string]: "0.22s" }}>
            <div
              className="relative aspect-[3/2] overflow-hidden rounded-[3px] [container-type:inline-size]"
              style={{ background: `radial-gradient(120% 90% at 35% 30%, #f6e7bc, ${BUFF} 70%)`, boxShadow: LIFT }}
            >
              <div
                className="absolute inset-0 grid grid-cols-[1.08fr_auto_1fr] grid-rows-[auto_1fr]"
                style={{ padding: "4.4cqw 4.6cqw 4cqw", columnGap: "4cqw" }}
              >
                {/* printed header */}
                <p className="col-span-3 flex items-baseline" style={{ color: PRINT, gap: "2.2cqw" }}>
                  <span lang="hi" className="font-semibold" style={{ fontSize: "3.4cqw" }}>
                    पोस्ट कार्ड
                  </span>
                  <span className={printed} style={{ fontSize: "2.9cqw", letterSpacing: "0.08em" }}>
                    Post card
                  </span>
                </p>

                {/* the message, by hand */}
                <div className="col-start-1 row-start-2 flex min-w-0 flex-col" style={{ color: INK, paddingTop: "2.6cqw" }}>
                  <p className={`${hand} leading-[0.98]`} style={{ fontSize: "7.6cqw" }}>
                    Wish you were here!
                  </p>
                  <p className={`${hand} leading-[1.3]`} style={{ fontSize: "3.3cqw", marginTop: "2.4cqw", opacity: 0.92 }}>
                    5,000 of us now, in every corner of India. Come and say hi at the next meetup.
                  </p>
                  <div className="mt-auto flex items-end" style={{ gap: "1.4cqw" }}>
                    <p className={hand} style={{ fontSize: "3.6cqw" }}>
                      — Kaz
                    </p>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={RHINO} alt="" aria-hidden="true" className="h-auto" style={{ width: "14cqw", marginBottom: "-0.8cqw" }} />
                  </div>
                </div>

                {/* the printed fold */}
                <span aria-hidden="true" className="col-start-2 row-start-2 w-px" style={{ background: PRINT, opacity: 0.55, marginTop: "2cqw" }} />

                {/* stamp box, address, PIN */}
                <div className="relative col-start-3 row-start-2 flex min-w-0 flex-col" style={{ paddingTop: "1.2cqw" }}>
                  <div className="flex justify-end">
                    <div className="relative flex justify-end border border-dashed" style={{ borderColor: `${PRINT}80`, padding: "1.1cqw", gap: "1cqw" }}>
                      {STAMPS.map((s) => (
                        <div
                          key={s.region}
                          className="kz-stamp shrink-0"
                          style={{ ["--perf" as string]: "4px", width: "11.5cqw", filter: "drop-shadow(0 1px 2px rgba(60,20,10,0.3))", rotate: `${s.tilt}deg` }}
                        >
                          <div className="relative overflow-hidden">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={`/images/regions/${s.region}-640.webp`} alt="" className="block aspect-[4/5] w-full object-cover" loading="lazy" />
                            <span
                              className={`${printed} pointer-events-none absolute text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.75)]`}
                              style={{ fontSize: "2.4cqw", right: "0.8cqw", bottom: "0.4cqw" }}
                            >
                              {s.value}
                            </span>
                          </div>
                        </div>
                      ))}
                      {/* The postmark, struck after the cards land: half on the
                      first stamp, half on the card, as a clerk's hand lands. */}
                      <div className="kz-strike pointer-events-none absolute" style={{ left: "-10cqw", top: "4.5cqw", width: "19.5cqw", rotate: "-12deg" }}>
                        <Ring today={today} />
                      </div>
                    </div>
                  </div>

                  <div className="mt-auto">
                    <p className={printed} style={{ color: PRINT, fontSize: "2.8cqw" }}>
                      To,
                    </p>
                    <Line>You</Line>
                    <Line>Anywhere in India</Line>
                    <div className="flex items-center" style={{ gap: "1.4cqw", marginTop: "2.4cqw" }}>
                      <span className={printed} style={{ color: PRINT, fontSize: "2.6cqw" }}>
                        PIN
                      </span>
                      <span aria-label={`PIN ${PIN}`} className="flex" style={{ gap: "0.8cqw" }}>
                        {PIN.split("").map((d, i) => (
                          <span
                            key={i}
                            aria-hidden="true"
                            className={`${hand} grid place-items-center border`}
                            style={{ borderColor: `${PRINT}99`, color: INK, width: "4.6cqw", height: "5.4cqw", fontSize: "3.6cqw" }}
                          >
                            {d}
                          </span>
                        ))}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              <Grain />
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

/** A printed address line with words written on it by hand. */
function Line({ children }: { children: React.ReactNode }) {
  return (
    <p
      className={`${hand} border-b leading-none`}
      style={{ borderColor: `${PRINT}70`, color: INK, fontSize: "4.2cqw", paddingTop: "2.2cqw", paddingBottom: "0.8cqw" }}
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
 * A strip of gamosa — the white Assamese cloth with its red woven borders —
 * used as tape across the print's corner, with torn ends.
 */
function GamosaTape() {
  // Zigzag ends: points down the left edge, then back up the right.
  const left = Array.from({ length: 7 }, (_, i) => `${i % 2 ? 4 : 0}% ${(i / 6) * 100}%`);
  const right = Array.from({ length: 7 }, (_, i) => `${i % 2 ? 96 : 100}% ${100 - (i / 6) * 100}%`);
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute"
      style={{
        width: "24cqw",
        height: "6.8cqw",
        left: "-6cqw",
        top: "1.4cqw",
        rotate: "-36deg",
        clipPath: `polygon(${[...left, ...right].join(", ")})`,
        background: [
          "linear-gradient(#c8102e,#c8102e) 0 20% / 100% 13% no-repeat",
          "linear-gradient(#c8102e,#c8102e) 0 80% / 100% 13% no-repeat",
          "repeating-linear-gradient(90deg, rgba(200,16,46,0.5) 0 2px, transparent 2px 9px) 0 50% / 100% 18% no-repeat",
          "#f5eddd",
        ].join(", "),
        opacity: 0.95,
      }}
    />
  );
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

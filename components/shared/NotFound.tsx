"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight } from "lucide-react";
import KzHeader from "@/components/kz/header/KzHeader";
import KzFooter from "@/components/kz/KzFooter";
import RangoliLayer from "@/components/home/rangoli/RangoliLayer";

/*
 * The 404: the hero's postcard, come back undelivered.
 *
 * The house wrote to the address in the browser bar and the post office sent
 * the card back: the address struck through in red, a "Return to sender"
 * rubber stamp across it with the pointing hand returned mail always carries,
 * a postmark from the dead letter office, and, when the address looks like a
 * real page with a slip in it, the clerk's forwarding address pencilled in
 * underneath (the nearest real page, a link). Behind it, the same powder
 * rangoli as the home page, which scatters under a hand.
 *
 * The card lands, the stamp is struck, then everything keeps still (only the
 * rangoli turns, slowly). Under reduced motion nothing moves.
 */

const BUFF = "#f1dda4";
const PRINT = "#9b3a1e";
const INK = "#1f3a8a";
const POSTMARK = "#3a2a52";
const RED_PENCIL = "#c8102e";
const STAMP_INK = "#a3123a";
const RHINO = "/images/hero/rhino.webp";

const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .42 0 0 0 0 .3 0 0 0 0 .14 0 0 0 .55 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";
const LIFT = "0 1px 1px rgba(70,8,14,0.28), 0 26px 44px -20px rgba(70,8,14,0.75)";

const hand = "font-[family-name:var(--kz-f-display)]";
const printed = "font-[family-name:var(--kz-f-sign)]";

/** The real pages a mistyped address is most likely meant for. */
const PLACES: { href: string; label: string; also?: string[] }[] = [
  { href: "/", label: "the home page", also: ["home", "index", "about", "house"] },
  { href: "/events", label: "Events", also: ["event", "fest", "fests"] },
  { href: "/council", label: "the Council", also: ["team", "core", "members"] },
  { href: "/kaziranga", label: "Kaziranga, the forest", also: ["forest", "national-park", "park", "rhino"] },
  { href: "/achievers", label: "Achievers", also: ["achiever", "achievements", "winners"] },
  { href: "/contributors", label: "Contributors", also: ["contributor", "volunteers"] },
  { href: "/meetups", label: "Meetups", also: ["meetup", "meet"] },
  { href: "/communities", label: "Internal communities", also: ["community", "clubs"] },
  { href: "/tak", label: "Kaziranga Tak", also: ["podcast", "episodes", "kaziranga-tak"] },
  { href: "/study", label: "the Study zone", also: ["study-zone", "studyzone", "resources"] },
  { href: "/iitm", label: "IITM corner", also: ["iitm-corner", "iitmcorner", "corner"] },
  { href: "/study/notes", label: "Notes" },
  { href: "/study/revision-sessions", label: "Revision sessions" },
  { href: "/study/youtube-channels", label: "YouTube channels" },
  { href: "/study/grade-calculator", label: "the grade calculator" },
  { href: "/study/grade-predictor", label: "the grade predictor" },
  { href: "/study/recommended-books", label: "Recommended books" },
  { href: "/dashboard", label: "your portal", also: ["portal", "my-portal"] },
  { href: "/login", label: "Log in", also: ["signin", "sign-in"] },
];

function distance(a: string, b: string) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const keep = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = keep;
    }
  }
  return row[b.length];
}

/** The clerk's guess: a known page under this address, a near spelling, or a known nickname. */
function forwardFor(path: string) {
  const p = decodeURIComponent(path).toLowerCase().replace(/\/+$/, "") || "/";
  if (p === "/") return null;
  // A deeper address under a real page: that page.
  const parent = PLACES.filter((x) => x.href !== "/" && p.startsWith(x.href + "/")).sort((a, b) => b.href.length - a.href.length)[0];
  if (parent) return parent;
  const last = p.split("/").filter(Boolean).pop() ?? "";
  const nick = PLACES.find((x) => x.also?.includes(last));
  if (nick) return nick;
  let best: (typeof PLACES)[number] | null = null;
  let bestD = Infinity;
  for (const x of PLACES) {
    if (x.href === "/") continue;
    const d = Math.min(distance(p, x.href), distance(last, x.href.split("/").pop() ?? ""));
    if (d < bestD) {
      bestD = d;
      best = x;
    }
  }
  return best && bestD <= Math.max(2, Math.floor(last.length * 0.34)) ? best : null;
}

/** "06 DEC 26", as a postmark prints it. Client only: the server cannot know the reader's day. */
function useToday() {
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => {
    const d = new Date();
    const m = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"][d.getMonth()];
    setToday(`${String(d.getDate()).padStart(2, "0")} ${m} ${String(d.getFullYear()).slice(2)}`);
  }, []);
  return today;
}

export default function NotFound() {
  // One page is built for every wrong address, so the address is read once it opens.
  const address = usePathname();
  const [pathname, setPathname] = useState("/");
  useEffect(() => setPathname(address || "/"), [address]);
  const forward = forwardFor(pathname);
  const shown = pathname.length > 34 ? `${pathname.slice(0, 32)}…` : pathname;

  return (
    <div className="kz-font flex min-h-screen flex-col bg-[#f5e9cf] text-[#1c130c]">
      <KzHeader />
      <main className="flex-1">
        <section className="kz-cloth relative overflow-hidden bg-[#c8102e] pt-[var(--kz-header-h)] text-[#f5e9cf]">
          <div className="relative mx-auto grid max-w-[90rem] gap-8 px-5 pb-16 pt-10 sm:px-8 md:px-12 lg:grid-cols-[0.95fr_1.05fr] lg:items-center lg:gap-6 lg:pb-24 lg:pt-14">
            {/* ── the words ── */}
            <div className="relative z-10">
              <h1 className="kz-display leading-[0.84]">
                <span className="kz-enter kz-offset block text-[clamp(6.5rem,19vw,15rem)] text-[#f6b51e]" style={{ ["--offset" as string]: "#1c130c" }}>
                  404
                </span>
                <span className="kz-enter mt-3 block text-[clamp(2.6rem,6.4vw,5.4rem)] text-[#f5e9cf]" style={{ ["--delay" as string]: "0.08s" }}>
                  Return to sender
                </span>
              </h1>
              <p className="kz-lead mt-6 max-w-[34rem] text-[#f5e9cf]/90">
                We took this to <span className="break-all rounded-[3px] bg-[#1c130c]/25 px-1.5 py-0.5 font-mono text-[0.9em]">{shown}</span> and knocked.
                Nobody lives there. The page has moved house, or the address has a slip in it.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link href="/" className="kz-btn kz-focus group bg-[#f6b51e] text-[#1c130c] hover:brightness-105">
                  Back to the house <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
                {forward ? (
                  <Link href={forward.href} className="kz-btn kz-btn--outline kz-focus text-[#f5e9cf]">
                    Go to {forward.label}
                  </Link>
                ) : (
                  <Link href="/events" className="kz-btn kz-btn--outline kz-focus text-[#f5e9cf]">
                    See events
                  </Link>
                )}
              </div>
              <nav aria-label="Other pages" className="mt-8">
                <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[0.98rem] text-[#f5e9cf]/85">
                  {[
                    { href: "/study", label: "Study zone" },
                    { href: "/iitm", label: "IITM corner" },
                    { href: "/council", label: "Council" },
                    { href: "/meetups", label: "Meetups" },
                  ].map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="kz-focus underline decoration-[#f6b51e]/60 decoration-2 underline-offset-[5px] hover:text-[#f5e9cf] hover:decoration-[#f6b51e]">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            </div>

            {/* ── the card that came back ── */}
            <ReturnedCard shown={shown} forward={forward} />
          </div>
        </section>
      </main>
      <KzFooter />
    </div>
  );
}

function ReturnedCard({ shown, forward }: { shown: string; forward: { href: string; label: string } | null }) {
  const today = useToday();
  return (
    <div className="relative mx-auto aspect-[1/0.92] w-full max-w-[44rem] sm:aspect-[1/0.86]">
      {/* Behind the card: the powder rangoli, which scatters under a hand. */}
      <RangoliLayer />

      <div className="pointer-events-none absolute inset-0 z-[6] grid place-items-center">
        <div data-postcard className="kz-paste pointer-events-auto relative w-[94%] sm:w-[86%]" style={{ ["--rot" as string]: "-3deg", ["--delay" as string]: "0.12s" }}>
          <div
            className="relative aspect-[3/2] overflow-hidden rounded-[3px] [container-type:inline-size]"
            style={{ background: `radial-gradient(120% 90% at 35% 30%, #f6e7bc, ${BUFF} 70%)`, boxShadow: LIFT }}
          >
            <div className="absolute inset-0 grid grid-cols-[1.08fr_auto_1fr] grid-rows-[auto_1fr]" style={{ padding: "4.4cqw 4.6cqw 4cqw", columnGap: "4cqw" }}>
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
                <p className={`${hand} leading-[0.98]`} style={{ fontSize: "7.2cqw" }}>
                  Dear page,
                </p>
                <p className={`${hand} leading-[1.3]`} style={{ fontSize: "3.3cqw", marginTop: "2.4cqw", opacity: 0.92 }}>
                  We came all the way to your door. The house is still here. Where did you go?
                </p>
                <div className="mt-auto flex items-end" style={{ gap: "1.4cqw" }}>
                  <p className={hand} style={{ fontSize: "3.6cqw" }}>
                    — Kaz
                  </p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={RHINO} alt="" aria-hidden="true" className="h-auto -scale-x-100" style={{ width: "14cqw", marginBottom: "-0.8cqw" }} />
                </div>
              </div>

              {/* the printed fold */}
              <span aria-hidden="true" className="col-start-2 row-start-2 w-px" style={{ background: PRINT, opacity: 0.55, marginTop: "2cqw" }} />

              {/* stamp, postmark, the address that wasn't */}
              <div className="relative col-start-3 row-start-2 flex min-w-0 flex-col" style={{ paddingTop: "1.2cqw" }}>
                <div className="flex justify-end">
                  <div className="relative border border-dashed" style={{ borderColor: `${PRINT}80`, padding: "1.1cqw" }}>
                    <div className="kz-stamp shrink-0" style={{ ["--perf" as string]: "4px", width: "12.5cqw", filter: "drop-shadow(0 1px 2px rgba(60,20,10,0.3))", rotate: "2deg" }}>
                      <div className="relative overflow-hidden">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src="/images/regions/delhi-640.webp" alt="" className="block aspect-[4/5] w-full object-cover" loading="lazy" />
                        <span className={`${printed} pointer-events-none absolute text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.75)]`} style={{ fontSize: "2.4cqw", right: "0.8cqw", bottom: "0.4cqw" }}>
                          ₹4
                        </span>
                      </div>
                    </div>
                    <div className="kz-strike pointer-events-none absolute" style={{ left: "-12cqw", top: "3.5cqw", width: "19.5cqw", rotate: "-10deg", ["--delay" as string]: "0.7s" }}>
                      <Postmark today={today} />
                    </div>
                  </div>
                </div>

                <div className="mt-auto">
                  <p className={printed} style={{ color: PRINT, fontSize: "2.8cqw" }}>
                    To,
                  </p>
                  {/* the address, struck out by the postman */}
                  <p className={`${hand} relative border-b leading-none`} style={{ borderColor: `${PRINT}70`, color: INK, fontSize: "3.6cqw", paddingTop: "2.2cqw", paddingBottom: "0.8cqw" }}>
                    <span className="block truncate">{shown}</span>
                    <span aria-hidden="true" className="kz-strike absolute left-[-2%] right-[-2%] top-[58%] h-[0.5cqw] rounded-full" style={{ background: RED_PENCIL, rotate: "-3deg", ["--delay" as string]: "1.05s" }} />
                  </p>
                  {forward ? (
                    <Link
                      href={forward.href}
                      className={`${hand} kz-strike kz-focus pointer-events-auto mt-[1.6cqw] inline-flex items-center leading-none underline decoration-dotted underline-offset-[0.8cqw] hover:decoration-solid`}
                      style={{ color: RED_PENCIL, fontSize: "3.7cqw", rotate: "-4deg", gap: "1cqw", ["--delay" as string]: "1.35s" }}
                    >
                      Try {forward.href} <ArrowRight aria-hidden style={{ width: "3.4cqw", height: "3.4cqw" }} />
                    </Link>
                  ) : (
                    <p className={`${hand} kz-strike mt-[1.6cqw] leading-none`} style={{ color: RED_PENCIL, fontSize: "3.7cqw", rotate: "-4deg", ["--delay" as string]: "1.35s" }}>
                      Not known here
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* the rubber stamp, struck across the card */}
            <div className="kz-strike pointer-events-none absolute mix-blend-multiply" style={{ left: "4%", top: "60%", width: "50%", rotate: "-9deg", ["--delay" as string]: "0.9s" }}>
              <ReturnStamp />
            </div>

            <span aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-40 mix-blend-multiply" style={{ backgroundImage: GRAIN }} />
          </div>
        </div>
      </div>
    </div>
  );
}

/** The dead letter office's round date stamp, worn the way rubber prints. */
function Postmark({ today }: { today: string | null }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 120 120" className="relative block w-full overflow-visible">
      <defs>
        <path id="nf-top" d="M22 60a38 38 0 0 1 76 0" />
        <path id="nf-bot" d="M14 60a46 46 0 0 0 92 0" />
        <filter id="nf-worn" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="4" />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -2.6 0 0 0 2.15" />
          <feComposite in="SourceGraphic" operator="in" />
        </filter>
      </defs>
      <g filter="url(#nf-worn)" opacity={0.82}>
        <g fill="none" stroke={POSTMARK}>
          <circle cx="60" cy="60" r="56" strokeWidth="2.6" />
          <circle cx="60" cy="60" r="51.5" strokeWidth="1.1" />
          <path d="M28 49h64M28 72h64" strokeWidth="1.6" />
        </g>
        <g fill={POSTMARK} style={{ font: "9.5px var(--kz-f-sign)", letterSpacing: "0.12em" }}>
          <text>
            <textPath href="#nf-top" startOffset="50%" textAnchor="middle">
              DEAD LETTER OFFICE
            </textPath>
          </text>
          <text>
            <textPath href="#nf-bot" startOffset="50%" textAnchor="middle">
              KAZIRANGA
            </textPath>
          </text>
          <text x="60" y="65" textAnchor="middle" style={{ font: "12.5px var(--kz-f-sign)", letterSpacing: "0.06em" }}>
            {today ?? "RETURNED"}
          </text>
          <text x="60" y="86" textAnchor="middle" style={{ font: "11px var(--kz-f-sign)", letterSpacing: "0.3em" }}>
            404
          </text>
        </g>
      </g>
    </svg>
  );
}

/** "Return to sender": the boxed rubber stamp with the pointing hand, in worn violet-red ink. */
function ReturnStamp() {
  return (
    <svg aria-hidden="true" viewBox="0 0 300 96" className="block w-full overflow-visible">
      <defs>
        <filter id="nf-rubber" x="-4%" y="-8%" width="108%" height="116%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="21" />
          <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -2.3 0 0 0 1.85" />
          <feComposite in="SourceGraphic" operator="in" />
        </filter>
      </defs>
      <g filter="url(#nf-rubber)" opacity={0.88}>
        <rect x="3" y="3" width="294" height="90" rx="7" fill="none" stroke={STAMP_INK} strokeWidth="4" />
        <rect x="11" y="11" width="278" height="74" rx="3" fill="none" stroke={STAMP_INK} strokeWidth="1.6" />
        {/* the pointing hand: a manicule, as on every piece of returned mail */}
        <g fill="none" stroke={STAMP_INK} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
          <path d="M22 36v26" />
          <path d="M27 36v26" />
          <rect x="31" y="36" width="20" height="26" rx="6" />
          <path d="M51 38h19a4 4 0 0 1 0 8H51" />
          <path d="M38 46h9M38 53h9" strokeWidth="2" />
        </g>
        <text x="172" y="50" textAnchor="middle" fill={STAMP_INK} style={{ font: "27px var(--kz-f-sign)", letterSpacing: "0.08em" }}>
          RETURN TO SENDER
        </text>
        <path d="M78 59h188" stroke={STAMP_INK} strokeWidth="1.4" />
        <text x="172" y="75" textAnchor="middle" fill={STAMP_INK} style={{ font: "11.5px var(--kz-f-sign)", letterSpacing: "0.22em" }}>
          NO SUCH PAGE · ADDRESS NOT KNOWN
        </text>
      </g>
    </svg>
  );
}

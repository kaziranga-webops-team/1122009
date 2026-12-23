import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { INSTAGRAM } from "@/components/home/story/constants";
import { JOIN_URL } from "@/components/kz/header/constants";

const link = "kz-focus font-semibold text-[#f6b51e] underline underline-offset-4";

/** What someone new to the house usually wants to know, answered on the spot. */
const QUESTIONS: { q: string; a: React.ReactNode }[] = [
  {
    q: "I was placed in Kaziranga. What do I do first?",
    a: (
      <>
        Fill the{" "}
        <a href={JOIN_URL} target="_blank" rel="noopener noreferrer" className={link}>
          two-minute form
        </a>{" "}
        and you will be added to the house WhatsApp groups. That is where everything starts.
      </>
    ),
  },
  {
    q: "Are there meetups near me?",
    a: (
      <>
        Open the map on the{" "}
        <Link href="/meetups" className={link}>
          Meetups page
        </Link>{" "}
        to see the cities where members have met.
      </>
    ),
  },
  {
    q: "Who do I talk to when I am stuck?",
    a: (
      <>
        The regional coordinator for your part of India. Tap their card on the{" "}
        <Link href="/council" className={link}>
          Council page
        </Link>{" "}
        to see how to reach them.
      </>
    ),
  },
];

/** The home page's last word: the usual questions, one open at a time, and the two ways to ask a person. */
export default function AskTheHouse() {
  return (
    <section id="ask" className="kz-halftone bg-[#2343b8]" style={{ ["--dot" as string]: "rgba(10,20,80,0.55)" }}>
      <div className="mx-auto grid max-w-[90rem] gap-9 px-5 py-14 sm:px-8 md:px-12 md:py-20 lg:grid-cols-[1fr_1.3fr] lg:gap-16">
        <div>
          <h2 className="kz-h2 kz-offset text-[clamp(2.2rem,4.6vw,3.8rem)] text-[#f6b51e]" style={{ ["--offset" as string]: "#e2387a" }}>
            Still have questions?
          </h2>
          <p className="kz-lead mt-4 max-w-md text-[#f5e9cf]/85">Write to us, or go straight to the people who run the house.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer" className="kz-btn kz-focus bg-[#f6b51e] text-[#1c130c]">
              Message us on Instagram <ArrowRight size={16} />
            </a>
            <Link href="/council" className="kz-btn kz-btn--outline kz-focus">
              Ask the people who run the house
            </Link>
          </div>
        </div>
        <div className="border-t border-[#f5e9cf]/30">
          {QUESTIONS.map(({ q, a }, i) => (
            <details key={q} name="ask-the-house" open={i === 0} className="group border-b border-[#f5e9cf]/30">
              <summary className="kz-focus flex min-h-14 cursor-pointer list-none items-center justify-between gap-5 py-3.5 [&::-webkit-details-marker]:hidden">
                <span className="kz-serif text-[1.2rem] leading-snug md:text-[1.4rem]">{q}</span>
                <Plus size={22} aria-hidden="true" className="shrink-0 text-[#f6b51e] transition-transform duration-300 group-open:rotate-45" />
              </summary>
              <p className="max-w-xl pb-6 text-[1.05rem] leading-relaxed text-[#f5e9cf]/90">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

"use client";

import Link from "next/link";
import { isPageHidden, useHiddenSections } from "@/lib/content/siteSections";
import { ArrowUpRight } from "lucide-react";
import { FaDiscord, FaInstagram, FaLinkedinIn, FaWhatsapp, FaYoutube } from "react-icons/fa";
import { SiLinktree } from "react-icons/si";
import { DISCORD_URL, JOIN_URL } from "@/components/kz/header/constants";
import AskTheHouse from "@/components/kz/AskTheHouse";
import { Postmark } from "@/components/kz/Motifs";

const INSTAGRAM = "https://www.instagram.com/kaziranga_iitm/";

const SOCIALS = [
  { Icon: FaInstagram, href: INSTAGRAM, label: "Instagram", bg: "#e2387a", ink: "#fff" },
  { Icon: FaWhatsapp, href: JOIN_URL, label: "WhatsApp", bg: "#0f5e48", ink: "#f5e9cf" },
  { Icon: FaYoutube, href: "http://www.youtube.com/@KazirangaHouse", label: "YouTube", bg: "#c8102e", ink: "#fff" },
  { Icon: FaLinkedinIn, href: "https://www.linkedin.com/company/kaziranga-iitm", label: "LinkedIn", bg: "#2343b8", ink: "#f5e9cf" },
  { Icon: SiLinktree, href: "https://linktr.ee/KazirangaHouseBS", label: "Linktree", bg: "#f6b51e", ink: "#1c130c" },
  // Shown as "soon" until DISCORD_URL is filled in.
  { Icon: FaDiscord, href: DISCORD_URL, label: "Discord", bg: "#5865f2", ink: "#fff" },
];

type FooterLink = { label: string; href: string; soon?: boolean };

/** The same three groups as the header, so the site is organised one way everywhere. */
const COLUMNS: { heading: string; short?: boolean; links: FooterLink[] }[] = [
  {
    heading: "The House",
    links: [
      { label: "Our story", href: "/#land" },
      { label: "Communities", href: "/communities" },
      { label: "Council", href: "/council" },
      { label: "Contributors", href: "/contributors" },
      { label: "Achievers", href: "/achievers" },
    ],
  },
  {
    heading: "Gatherings",
    short: true,
    links: [
      { label: "Meetups", href: "/meetups" },
      { label: "Events", href: "/events" },
      { label: "Kaziranga Tak", href: "/tak" },
    ],
  },
  {
    heading: "Learn",
    links: [
      { label: "Study zone", href: "/study" },
      { label: "Notes", href: "/study/notes" },
      { label: "Revision sessions", href: "/study/revision-sessions" },
      { label: "YouTube channels", href: "/study/youtube-channels" },
      { label: "GPA calculator", href: "/study/grade-calculator" },
      { label: "IITM corner", href: "/iitm" },
    ],
  },
];

const isOutside = (href: string) => /^https?:/.test(href);

/**
 * The close of every page: a rounded sheet with the house's name set huge and
 * hanging from its bar, the ways to reach us, the way to the page about the
 * forest, and the site's three groups.
 * The home page also opens it with the questions first-time visitors
 * still have (`ask`); other pages go straight to the footer.
 */
export default function KzFooter({ ask = false, under }: { ask?: boolean; under?: string }) {
  const hidden = useHiddenSections();
  // `under`: the colour of the section above, showing in the rounded corners.
  return (
    <div style={under ? { background: under } : undefined}>
    <footer className="kz-font relative overflow-hidden rounded-t-[2rem] bg-[#1c130c] text-[#f5e9cf] md:rounded-t-[3rem]">
      {ask && <AskTheHouse />}

      <div className="mx-auto max-w-[90rem] px-5 pt-14 sm:px-8 md:px-12 md:pt-20">
        <div className="flex items-start gap-6">
          <p aria-hidden="true" className="kz-display kz-hang min-w-0 flex-1 text-[18.2vw] sm:text-[clamp(3.6rem,13vw,12rem)] text-[#f5e9cf]" style={{ ["--hang-color" as string]: "#c8102e" }}>
            <span>Kaziranga</span>
          </p>
          {/* Only where there is room beside the name. The stamp sets its own
              display, so the wrapper is what hides it on smaller screens. */}
          <span className="hidden shrink-0 lg:block">
            <Postmark
              className="w-36 rotate-[-10deg] text-[0.95rem] xl:w-40"
              color="#f6b51e"
              top="BEYOND LIMITS"
              bottom="IIT MADRAS BS"
              center={
                <>
                  HOUSE
                  <br />
                  {new Date().getFullYear()}
                </>
              }
            />
          </span>
        </div>

        <div className="mt-7 grid grid-cols-2 gap-x-6 gap-y-9 pb-10 md:mt-12 md:grid-cols-3 md:gap-10 md:pb-20 lg:grid-cols-[1.75fr_1fr_1fr_1fr] lg:gap-8">
          <div className="col-span-2 md:col-span-3 lg:col-span-1">
            <p className="kz-lead max-w-sm text-[#f5e9cf]/75 md:max-w-md lg:max-w-sm">Creators, leaders, dreamers — a student house of the IIT Madras BS degree, named for a floodplain in Assam.</p>
            <ul className="mt-6 grid grid-cols-6 gap-2 sm:flex sm:flex-wrap md:mt-7">
              {SOCIALS.map(({ Icon, href, label, bg, ink }) => {
                const tile = { background: bg, color: ink, clipPath: "polygon(6px 0, calc(100% - 6px) 0, 100% 6px, 100% calc(100% - 6px), calc(100% - 6px) 100%, 6px 100%, 0 calc(100% - 6px), 0 6px)" };
                return (
                  <li key={label} className="relative">
                    {href ? (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={label}
                        title={label}
                        className="kz-focus grid h-12 w-full place-items-center sm:h-11 sm:w-11 transition-transform duration-300 hover:-translate-y-1 hover:rotate-[-6deg]"
                        style={tile}
                      >
                        <Icon size={17} />
                      </a>
                    ) : (
                      // Not ready yet (the Discord server): shown, but not a link.
                      <span role="img" aria-label={`${label}, coming soon`} title={`${label}: coming soon`} className="grid h-12 w-full place-items-center sm:h-11 sm:w-11 opacity-55" style={tile}>
                        <Icon size={17} />
                      </span>
                    )}
                    {!href && (
                      <span aria-hidden="true" className="absolute -right-1.5 -top-2 rounded-full bg-[#f6b51e] px-1.5 py-px text-[0.58rem] font-bold uppercase tracking-wide text-[#1c130c]">
                        Soon
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
            {/* The one link here that is more than a line of text. */}
            <Link href="/kaziranga" className="kz-focus group mt-6 flex items-stretch bg-[#0f4a39] transition-colors hover:bg-[#12573f] sm:max-w-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/kaziranga/flood-rhino-640.webp" alt="" width={640} height={427} loading="lazy" className="h-auto min-h-20 w-24 shrink-0 object-cover object-[9%_60%] sm:min-h-24 sm:w-28" />
              <span className="min-w-0 self-center px-3.5 py-2 sm:px-4">
                <span className="kz-serif block text-[1.18rem] leading-tight text-[#f6b51e] underline decoration-[#f6b51e]/45 decoration-2 underline-offset-4 group-hover:decoration-[#f6b51e] sm:text-[1.28rem]">
                  Know about Kaziranga
                </span>
                <span className="mt-1.5 block text-[0.92rem] leading-snug text-[#f5e9cf]/85">The forest we are named after</span>
              </span>
            </Link>
          </div>

          {/* Phones: the two long groups side by side, and the short one in a line under them. */}
          {COLUMNS.map((col) => (
            <nav key={col.heading} aria-label={col.heading} className={col.short ? "max-md:order-last max-md:col-span-2 max-md:border-t max-md:border-[#f5e9cf]/15 max-md:pt-6" : ""}>
              <h2 className="kz-serif text-[1.35rem] leading-tight text-[#f6b51e]">{col.heading}</h2>
              <ul className={`mt-2 md:mt-3 ${col.short ? "max-md:flex max-md:flex-wrap max-md:gap-x-8" : ""}`}>
                {col.links.filter((l) => !isPageHidden(hidden, l.href)).map((l) => (
                  <li key={l.label}>
                    {l.soon || !l.href ? (
                      <span className="inline-flex items-center gap-2 py-1.5 text-[1.02rem] text-[#f5e9cf]/50">
                        {l.label}
                        <span className="rounded-full border border-[#f6b51e]/50 px-1.5 py-px text-[0.62rem] font-bold uppercase tracking-wide text-[#f6b51e]">Soon</span>
                      </span>
                    ) : isOutside(l.href) ? (
                      <a href={l.href} target="_blank" rel="noopener noreferrer" className="kz-focus group inline-flex items-center gap-1 py-1.5 text-[1.02rem] text-[#f5e9cf]/85 transition-colors hover:text-[#f6b51e]">
                        {l.label}
                        <ArrowUpRight size={14} className="opacity-60" aria-hidden="true" />
                      </a>
                    ) : (
                      <Link href={l.href} className="kz-focus inline-block py-1.5 text-[1.02rem] text-[#f5e9cf]/85 transition-colors hover:text-[#f6b51e]">
                        {l.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>

      <div className="border-t border-[#f5e9cf]/12">
        <div className="mx-auto flex max-w-[90rem] flex-col-reverse gap-1 px-5 py-5 text-[0.85rem] text-[#f5e9cf]/70 sm:px-8 md:flex-row md:items-center md:justify-between md:px-12">
          <p>© {new Date().getFullYear()} Kaziranga House, IIT Madras BS degree. Built by the house web team.</p>
          <nav aria-label="Legal" className="flex gap-5">
            <Link href="/privacy" className="kz-focus py-2 underline-offset-2 transition-colors hover:text-[#f6b51e] hover:underline">
              Privacy policy
            </Link>
            <Link href="/terms" className="kz-focus py-2 underline-offset-2 transition-colors hover:text-[#f6b51e] hover:underline">
              Terms of use
            </Link>
          </nav>
        </div>
      </div>
    </footer>
    </div>
  );
}

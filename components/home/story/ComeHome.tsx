"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { FaInstagram, FaWhatsapp, FaYoutube } from "react-icons/fa";
import { JOIN_URL } from "@/components/kz/header/constants";
import { ChapterTitle, Gamosa } from "@/components/kz/Motifs";
import { useSiteImageState } from "@/lib/content/siteImages";
import { cdnImage } from "@/lib/content/api";
import { INSTAGRAM, YOUTUBE } from "@/components/home/story/constants";

/* ═══ VIII. Come home ═══════════════════════════════════════════════ */

const WAYS = [
  { label: "WhatsApp groups", href: JOIN_URL, Icon: FaWhatsapp, bg: "#0f5e48", ink: "#f5e9cf" },
  { label: "Instagram", href: INSTAGRAM, Icon: FaInstagram, bg: "#e2387a", ink: "#fff" },
  { label: "YouTube", href: YOUTUBE, Icon: FaYoutube, bg: "#c8102e", ink: "#fff" },
];

export function ComeHome() {
  const { images, ready } = useSiteImageState();
  const pic = images["Home · Join the house"];
  return (
    <section id="join" className="kz-font relative scroll-mt-[var(--kz-header-h)] overflow-hidden bg-[#1c130c] text-[#f5e9cf]">
      <Gamosa dark />
      <div className="mx-auto grid max-w-[90rem] items-center gap-14 px-5 py-20 sm:px-8 md:px-12 md:py-28 lg:grid-cols-[1fr_1.1fr]">
        <figure>
          <div className="kz-folio--dark kz-folio overflow-hidden">
            {/* Howrah Bridge only once we know nothing was uploaded, so it never flashes first. */}
            {ready ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={pic ? cdnImage(pic.url, 1200) : "/images/regions/kolkata-1200.webp"}
                alt={pic ? pic.alt : "An illustration of Howrah Bridge, Kolkata"}
                loading="lazy"
                className="kz-fade-in aspect-[1.55] w-full object-cover"
              />
            ) : (
              <span aria-hidden="true" className="block aspect-[1.55] w-full bg-white/5" />
            )}
          </div>
        </figure>

        <div>
          <ChapterTitle className="text-[#f6b51e]" offset="#c8102e">
            Come home
          </ChapterTitle>
          {/* Students don't choose a house: each is placed in one, and the
              houses compete all year. This is for the ones placed here. */}
          <p className="kz-lead mt-6 max-w-lg text-[#f5e9cf]/85">
            Every IIT Madras BS student is placed in a house, and the houses compete all year. If yours is Kaziranga, this is home: a family from
            every corner of India that argues now and then, and still shows up for each other every time.
          </p>
          <p className="kz-lead mt-4 max-w-lg text-[#f5e9cf]/85">Say hello in the groups, come to a meetup near you, or help run the next event.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={JOIN_URL} target="_blank" rel="noopener noreferrer" className="kz-btn kz-btn--red kz-focus group">
              Join the house <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" />
            </a>
            <Link href="/meetups" className="kz-btn kz-btn--outline kz-focus">
              Find a meetup
            </Link>
          </div>
          <ul className="mt-12 flex flex-wrap gap-3">
            {WAYS.map((w) => (
              <li key={w.label}>
                <a
                  href={w.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="kz-focus kz-signboard inline-flex items-center gap-2.5 py-2.5 pl-4 pr-9 font-[family-name:var(--kz-f-sign)] text-[0.78rem] uppercase tracking-[0.12em] transition-transform duration-300 hover:translate-x-1"
                  style={{ background: w.bg, color: w.ink }}
                >
                  <w.Icon size={15} /> {w.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

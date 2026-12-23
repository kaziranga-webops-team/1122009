"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { FaInstagram, FaYoutube } from "react-icons/fa";
import { JOIN_URL } from "@/components/kz/header/constants";
import { ChapterTitle, Gamosa } from "@/components/kz/Motifs";
import type { SiteImages } from "@/lib/content/siteImages";
import { cdnImage } from "@/lib/content/api";
import { INSTAGRAM, YOUTUBE } from "@/components/home/story/constants";

/* ═══ VIII. Come home ═══════════════════════════════════════════════ */

const FOLLOW = [
  { label: "Instagram", href: INSTAGRAM, Icon: FaInstagram },
  { label: "YouTube", href: YOUTUBE, Icon: FaYoutube },
];

export function ComeHome({ images }: { images: SiteImages }) {
  const pic = images["Home · Join the house"];
  return (
    <section id="join" className="kz-font relative scroll-mt-[var(--kz-header-h)] overflow-hidden bg-[#1c130c] text-[#f5e9cf]">
      <Gamosa dark />
      <div className="mx-auto grid max-w-[90rem] items-center gap-10 px-5 py-14 sm:px-8 md:px-12 md:py-20 lg:grid-cols-[1.2fr_1fr] lg:gap-16">
        <figure>
          <div className="kz-folio--dark kz-folio overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={pic ? cdnImage(pic.url, 1200) : "/images/regions/kolkata-1200.webp"}
              alt={pic ? pic.alt : "An illustration of Howrah Bridge, Kolkata"}
              loading="lazy"
              className="aspect-[1.55] w-full object-cover"
            />
          </div>
        </figure>

        <div>
          <ChapterTitle className="text-[#f6b51e]" offset="#c8102e">
            Come home
          </ChapterTitle>
          {/* Students don't choose a house: each is placed in one, and the
              houses compete all year. This is for the ones placed here. */}
          <p className="kz-serif mt-6 text-[clamp(1.4rem,2.1vw,1.9rem)] leading-snug">Placed in Kaziranga? You already belong here.</p>
          <p className="kz-lead mt-4 max-w-lg text-[#f5e9cf]/85">
            There are 5,000 of us, from every corner of India. Someone to ask when a week gets hard, a team to play for in Aarohan, and a friend to
            have chai with in the next city you visit.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={JOIN_URL} target="_blank" rel="noopener noreferrer" className="kz-btn kz-focus group bg-[#f6b51e] text-[#1c130c]">
              Join the house groups <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" />
            </a>
            <Link href="/meetups" className="kz-btn kz-btn--outline kz-focus">
              Find a meetup
            </Link>
          </div>
          <ul className="mt-6 flex flex-wrap gap-x-7">
            {FOLLOW.map((w) => (
              <li key={w.label}>
                <a
                  href={w.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="kz-focus inline-flex min-h-11 items-center gap-2.5 text-[1rem] text-[#f5e9cf]/85 underline-offset-4 transition-colors hover:text-[#f6b51e] hover:underline"
                >
                  <w.Icon size={17} aria-hidden="true" /> {w.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

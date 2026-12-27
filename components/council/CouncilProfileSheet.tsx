"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Globe, Mail, MapPin } from "lucide-react";
import { FaGithub, FaInstagram, FaLinkedin, FaWhatsapp } from "react-icons/fa";
import BottomSheet from "@/components/kz/BottomSheet";
import CommunityPatch from "@/components/communities/CommunityPatch";
import HeadPortrait from "@/components/communities/heads/HeadPortrait";
import { useAuth } from "@/context/AuthContext";
import { communityBySlug } from "@/lib/communities/communities";
import { tenureLabel, type Tier } from "@/lib/council/council";
import type { CouncilPerson } from "@/lib/council/councilProfile";

/** Each part of the council keeps the colour it has on the council page. */
const TIER_ACCENT: Record<Tier, string> = { leadership: "#2343b8", rc: "#0f5e48", heads: "#e2387a", teams: "#c8102e" };

/** What the card already knows, so the panel opens filled in at once. */
export interface ProfileSeed {
  slug: string;
  name: string;
  role: string;
  image: string;
  tagline: string;
  tier: Tier;
  /** The council year of the card they were opened from. */
  tenure?: string;
  /** Every year they served, newest first, and the council on show now. */
  terms?: { role: string; tenure: string }[];
  currentTenure?: string;
  community?: string | null;
  /** From the council list, as the council page has always shown them. */
  phone?: string;
  email?: string;
}

const whatsapp = (phone: string) => {
  let d = phone.replace(/\D/g, "");
  if (d.length === 10) d = `91${d}`;
  return `https://wa.me/${d}`;
};

/**
 * A council member's profile, opened from their card as a panel from the
 * bottom (no page to load). The card's own details show straight away; what
 * the person chose to share (about, skills, links, years) fills in after.
 */
export default function CouncilProfileSheet({ seed, onClose }: { seed: ProfileSeed; onClose: () => void }) {
  const { user } = useAuth();
  const [p, setP] = useState<CouncilPerson | null>(null);
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch(`/api/council/person?slug=${encodeURIComponent(seed.slug)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d: CouncilPerson | null) => alive && setP(d))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [seed.slug]);

  const now = p?.terms[0];
  const communitySlug = now?.community ?? seed.community;
  const community = communitySlug ? communityBySlug(communitySlug) : undefined;
  const ink = community?.ink ?? "#fff8e6";
  const accent = community?.bg ?? TIER_ACCENT[now?.tier ?? seed.tier];
  const first = seed.name.split(" ")[0];
  // The card that was tapped decides the poster and role; the rest is about the person.
  const image = seed.image || p?.image || "";
  const role = seed.role || now?.role || "";
  const terms = seed.terms ?? p?.terms ?? [];
  const currentTenure = seed.currentTenure ?? p?.currentTenure;
  const tenure = seed.tenure ?? now?.tenure;
  const tagline = p?.tagline || seed.tagline;
  // How to reach them: the council list's number and email (as the council page shows them).
  const phone = seed.phone || p?.phone || "";
  const email = seed.email || p?.email || "";

  const links = [
    p?.profile.linkedin && { href: p.profile.linkedin, label: "LinkedIn", Icon: FaLinkedin },
    p?.profile.github && { href: p.profile.github, label: "GitHub", Icon: FaGithub },
    p?.profile.instagram && { href: p.profile.instagram, label: "Instagram", Icon: FaInstagram },
    p?.profile.website && { href: p.profile.website, label: "Website", Icon: Globe },
  ].filter(Boolean) as { href: string; label: string; Icon: React.ComponentType<{ className?: string }> }[];

  return (
    <BottomSheet flush label={`${seed.name}'s profile`} onClose={onClose}>
      <div className="md:grid md:min-h-[30rem] md:grid-cols-[20rem_minmax(0,1fr)]">
        {/* Who it is, on their own colour: beside the poster on a phone, under it on a laptop. */}
        <div className="relative overflow-clip" style={{ background: accent, color: ink }}>
          <span aria-hidden className="kz-rays absolute inset-0" />
          <div className="relative flex items-end gap-4 px-5 pb-5 pt-9 md:sticky md:top-0 md:block md:p-7">
            <div className="w-[42%] max-w-[13rem] shrink-0 shadow-[0_18px_30px_-16px_rgba(0,0,0,0.7)] md:w-full md:max-w-none">
              {image && !broken ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={image} alt={seed.name} className="block h-auto w-full" onError={() => setBroken(true)} />
              ) : community ? (
                <HeadPortrait name={seed.name} c={community} sizes="300px" />
              ) : (
                <span className="kz-display grid aspect-[4/5] w-full place-items-center bg-[#1c130c] text-[4.5rem] text-[#f6b51e]">{seed.name.charAt(0)}</span>
              )}
            </div>
            <div className="min-w-0 flex-1 md:mt-5">
              <h2 className="kz-display text-[clamp(1.3rem,6.5vw,2.1rem)] leading-[1.1] break-words md:text-[2rem]">{seed.name}</h2>
              <p className="mt-2 text-[1.02rem] font-semibold leading-snug">{role}</p>
              {tenure && <p className="mt-0.5 text-[0.92rem] opacity-90">Council {tenureLabel(tenure)}</p>}
            </div>
          </div>
        </div>

        <div className="min-w-0 px-5 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-5 md:px-8 md:pb-8 md:pr-20 md:pt-8">
          {p?.profile.headline && <p className="mb-4 text-[1.05rem] font-semibold text-[#4a3a29]">{p.profile.headline}</p>}
          {tagline && <p className="kz-serif mb-5 text-[1.25rem] leading-snug text-[#1c130c] md:text-[1.45rem]">&ldquo;{tagline}&rdquo;</p>}

          {(phone || email) && (
            <section aria-labelledby="reach-title">
              <h3 id="reach-title" className="kz-serif text-[1.2rem]">
                Message {first}
              </h3>
              <div className="mt-2.5 flex gap-2.5">
                {phone && (
                  <a href={whatsapp(phone)} target="_blank" rel="noopener noreferrer" className="kz-focus inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-[10px] bg-[#25d366] px-3 text-[0.98rem] font-semibold text-[#0b1a10] transition-[filter] hover:brightness-95">
                    <FaWhatsapp className="h-[1.15rem] w-[1.15rem]" aria-hidden /> WhatsApp
                  </a>
                )}
                {email && (
                  <a href={`mailto:${email}`} className="kz-focus inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-[10px] bg-[#1c130c] px-3 text-[0.98rem] font-semibold text-[#f5e9cf] transition-colors hover:bg-[#3a2a1c]">
                    <Mail className="h-[1.15rem] w-[1.15rem]" aria-hidden /> Email
                  </a>
                )}
              </div>
            </section>
          )}

          {(now?.region || community) && (
            <div className="mt-5 flex flex-wrap gap-2">
              {now?.region && (
                <Link href="/meetups" className="kz-focus inline-flex min-h-11 items-center gap-2 rounded-[10px] border-[1.5px] border-[#1c130c]/25 px-4 text-[0.92rem] font-semibold hover:border-[#1c130c]/50">
                  <MapPin size={15} aria-hidden /> {now.region} region
                </Link>
              )}
              {community && (
                <Link href={`/communities/${community.slug}`} className="kz-focus inline-flex min-h-11 items-center gap-2 rounded-[10px] border-[1.5px] border-[#1c130c]/25 py-1 pl-1 pr-4 text-[0.92rem] font-semibold hover:border-[#1c130c]/50">
                  <CommunityPatch c={community} size={34} /> {community.name}
                </Link>
              )}
            </div>
          )}

          {p?.profile.about && (
            <section className="mt-7">
              <h3 className="kz-serif text-[1.3rem]">About {first}</h3>
              <p className="mt-2 whitespace-pre-line text-[1rem] leading-relaxed text-[#4a3a29]">{p.profile.about}</p>
            </section>
          )}

          {(p?.profile.skills?.length ?? 0) > 0 && (
            <section className="mt-6">
              <h3 className="kz-serif text-[1.3rem]">Good at</h3>
              <ul className="mt-2.5 flex flex-wrap gap-2">
                {p!.profile.skills!.map((s) => (
                  <li key={s} className="rounded-[8px] px-3 py-1.5 text-[0.9rem] font-semibold text-[#1c130c]" style={{ background: `${accent}22` }}>
                    {s}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {links.length > 0 && (
            <ul className="mt-6 flex flex-wrap gap-2" aria-label={`Find ${first}`}>
              {links.map(({ href, label, Icon }) => (
                <li key={label}>
                  <a
                    href={href}
                    target={href.startsWith("http") ? "_blank" : undefined}
                    rel="noopener noreferrer"
                    className="kz-focus inline-flex min-h-11 items-center gap-2 rounded-[10px] bg-[#1c130c] px-4 text-[0.92rem] font-semibold text-[#f5e9cf] transition-transform duration-200 hover:-translate-y-0.5"
                  >
                    <Icon className="h-4 w-4" aria-hidden /> {label}
                  </a>
                </li>
              ))}
            </ul>
          )}

          {terms.length > 1 && (
            <section className="mt-7 first:mt-0">
              <h3 className="kz-serif text-[1.3rem]">Years on the council</h3>
              <ol className="mt-2.5">
                {terms.map((t) => {
                  const current = t.tenure === currentTenure;
                  return (
                    <li
                      key={`${t.tenure}-${t.role}`}
                      className={`relative flex items-baseline justify-between gap-4 border-b border-dashed border-[#1c130c]/20 py-2.5 pl-6 ${current ? "font-semibold" : ""}`}
                      aria-current={current ? "true" : undefined}
                    >
                      {/* the current year: a red pointer and rule, no words */}
                      {current && (
                        <>
                          <span aria-hidden className="absolute left-0 top-1/2 h-0 w-0 -translate-y-1/2 border-y-[6px] border-l-[9px] border-y-transparent border-l-[#c8102e]" />
                          <span aria-hidden className="absolute bottom-[-1px] left-6 right-0 h-[2px] bg-[#c8102e]" />
                        </>
                      )}
                      <span className={current ? "text-[#1c130c]" : "font-semibold text-[#4a3a29]"}>{t.role}</span>
                      <span className={`shrink-0 text-[0.95rem] tabular-nums ${current ? "text-[#c8102e]" : "text-[#5e4a35]"}`}>{tenureLabel(t.tenure)}</span>
                    </li>
                  );
                })}
              </ol>
            </section>
          )}

          {/* an invitation in, for anyone not signed in */}
          {!user && (
            <div className="mt-7 flex flex-col gap-3 rounded-[12px] bg-[#1c130c] p-5 text-[#f5e9cf] sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[0.98rem] leading-snug">
                <span className="kz-serif block text-[1.25rem] text-[#f6b51e]">There&apos;s more inside</span>
                Sign in to register for events and join communities.
              </p>
              <Link href={`/login?redirect=${encodeURIComponent("/dashboard")}`} className="kz-btn kz-btn--sm shrink-0 justify-center bg-[#f6b51e] text-[#1c130c] hover:brightness-105">
                Sign in
              </Link>
            </div>
          )}
        </div>
      </div>
    </BottomSheet>
  );
}

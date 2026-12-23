import Link from "next/link";
import { HOUSE_EMAIL } from "@/lib/core/contact";
import KzHeader from "@/components/kz/header/KzHeader";
import KzFooter from "@/components/kz/KzFooter";
import PageHero from "@/components/kz/PageHero";

/** The house's contact for anything about these pages. */
export const LEGAL_CONTACT = HOUSE_EMAIL;

/** The shared sheet for the privacy policy and the terms of use. */
export function LegalPage({
  title,
  intro,
  updated,
  other,
  children,
}: {
  title: string;
  intro: string;
  updated: string;
  /** The other legal page, linked at the end. */
  other: { href: string; label: string };
  children: React.ReactNode;
}) {
  return (
    <div className="kz-font kz-paper min-h-screen bg-[#f5e9cf] text-[#1c130c] selection:bg-[#0f5e48]/20">
      <KzHeader />
      <main>
        <PageHero
          ground="forest"
          title={[title]}
          intro={intro}
          aside={<p className="text-[0.95rem] text-[#5e4a35] md:text-right">Last updated {updated}</p>}
        />
        <div className="mx-auto max-w-[90rem] px-5 pb-20 pt-4 sm:px-8 md:px-12">
          <div className="max-w-3xl">
            {children}
            <p className="border-t border-[#1c130c]/15 pt-8 text-[1rem] text-[#5e4a35]">
              Also read our{" "}
              <Link href={other.href} className="kz-focus font-semibold underline underline-offset-2 hover:text-[#0f5e48]">
                {other.label}
              </Link>
              .
            </p>
          </div>
        </div>
      </main>
      <KzFooter />
    </div>
  );
}

/** One titled part of a legal page. */
export function LegalSection({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="border-t border-[#1c130c]/15 py-10 first:border-t-0 md:py-12">
      <h2 id={id} className="kz-serif text-[clamp(1.6rem,2.6vw,2.2rem)]">
        {title}
      </h2>
      <div className="mt-5 space-y-4 text-[1.05rem] leading-relaxed text-[#3b2d20]">{children}</div>
    </section>
  );
}

/** A bulleted list in the legal pages' style. */
export function LegalList({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="list-disc space-y-1.5 pl-5 marker:text-[#0f5e48]">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}

/** The contact address as a mail link. */
export function ContactLink() {
  return (
    <a href={`mailto:${LEGAL_CONTACT}`} className="kz-focus font-semibold underline underline-offset-2 hover:text-[#0f5e48]">
      {LEGAL_CONTACT}
    </a>
  );
}

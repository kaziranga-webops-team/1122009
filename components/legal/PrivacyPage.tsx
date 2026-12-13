import Link from "next/link";
import KzHeader from "@/components/kz/header/KzHeader";
import KzFooter from "@/components/kz/KzFooter";
import PageHero from "@/components/kz/PageHero";

/*
 * Privacy: what the house keeps about a member, who can see it, where it
 * lives and how to have it removed. Plain language, and only what the site
 * really does. Update UPDATED (and the "Where it is kept" section) whenever
 * that changes, e.g. when the portal finishes moving to Supabase.
 */

const UPDATED = "13 December 2026";
const CONTACT = "kaziranga.webops@gmail.com";

const KEEP: { title: string; items: string[] }[] = [
  {
    title: "When you sign in with Google",
    items: ["Your name, your IIT Madras email address and your Google profile photo."],
  },
  {
    title: "From the house allocation sheet",
    items: [
      "Your term, house and allocated region. We check these to confirm you are a Kaziranga member, and you cannot change them yourself.",
    ],
  },
  {
    title: "What you add",
    items: ["Your phone number, level, programme and region on your profile."],
  },
  {
    title: "When you take part",
    items: [
      "Event registrations, with a copy of your details at the time, your answers to the event's questions, and anything you submit.",
      "Team names and team invitations.",
      "Your answers to house forms.",
      "Requests to join a community.",
    ],
  },
  {
    title: "Only if you choose to",
    items: [
      "A public profile (a headline, a few lines about you, skills and links), and whether your email and phone show on it.",
      "Contact details on a report that a link is out of date.",
    ],
  },
];

const WHO: { who: string; sees: string }[] = [
  { who: "You", sees: "Everything above about you, on your profile and My events." },
  {
    who: "Event organisers (admins and regional coordinators)",
    sees: "Registrations for the events they run, with the details on them, so they can contact participants and run the event.",
  },
  {
    who: "Community heads",
    sees: "Registrations and join requests for their own community's events only.",
  },
  {
    who: "Super admins (the house web team)",
    sees: "The member list and roles, and a record of admin actions such as role changes.",
  },
  {
    who: "Anyone visiting the site",
    sees: "Event results, which name the winners, and your public profile if you are on the council or lead a community and have filled it in. Nothing else.",
  },
];

const WHERE: { name: string; what: string }[] = [
  {
    name: "Google Firebase",
    what: "Member accounts and portal data. We are moving these to Supabase, with servers in Mumbai, India, and will update this page when the move is done.",
  },
  { name: "Supabase (Mumbai, India)", what: "The website's public content, such as events, the council and study links." },
  { name: "Google Sheets kept by the house", what: "The allocation sheet we check membership against, and community join requests." },
  { name: "Cloudinary", what: "Pictures, such as event posters and profile photos." },
  { name: "Vercel", what: "Runs the website itself." },
];

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="border-t border-[#1c130c]/15 py-10 first:border-t-0 md:py-12">
      <h2 id={id} className="kz-serif text-[clamp(1.6rem,2.6vw,2.2rem)]">
        {title}
      </h2>
      <div className="mt-5 space-y-4 text-[1.05rem] leading-relaxed text-[#3b2d20]">{children}</div>
    </section>
  );
}

export default function PrivacyPage() {
  return (
    <div className="kz-font kz-paper min-h-screen bg-[#f5e9cf] text-[#1c130c] selection:bg-[#0f5e48]/20">
      <KzHeader />
      <main>
        <PageHero
          ground="forest"
          title={["Privacy"]}
          intro="What the house keeps about you, who can see it, where it is kept, and how to have it removed."
          aside={<p className="text-[0.95rem] text-[#5e4a35] md:text-right">Last updated {UPDATED}</p>}
        />

        <div className="mx-auto max-w-[90rem] px-5 pb-20 pt-4 sm:px-8 md:px-12">
          <div className="max-w-3xl">
            <Section id="keep" title="What we keep">
              <div className="space-y-6">
                {KEEP.map((k) => (
                  <div key={k.title}>
                    <h3 className="font-semibold text-[#1c130c]">{k.title}</h3>
                    <ul className="mt-2 list-disc space-y-1.5 pl-5 marker:text-[#0f5e48]">
                      {k.items.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
              <p>
                Likes on Kaziranga Tak are counted without names. We do not run advertising or analytics on the site, and
                we never sell or share your details with anyone outside the house.
              </p>
            </Section>

            <Section id="why" title="Why we keep it">
              <p>
                To confirm you are a member of the house, to run events and teams, to contact you about events you have
                joined, to post notices, and to keep the house's record of who took part and who won.
              </p>
            </Section>

            <Section id="who" title="Who can see it">
              <dl className="divide-y divide-[#1c130c]/10 border-y border-[#1c130c]/10">
                {WHO.map((w) => (
                  <div key={w.who} className="grid gap-1 py-4 sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] sm:gap-6">
                    <dt className="font-semibold text-[#1c130c]">{w.who}</dt>
                    <dd>{w.sees}</dd>
                  </div>
                ))}
              </dl>
            </Section>

            <Section id="where" title="Where it is kept">
              <p>These services store or process data for the house, each under its own security:</p>
              <dl className="divide-y divide-[#1c130c]/10 border-y border-[#1c130c]/10">
                {WHERE.map((w) => (
                  <div key={w.name} className="grid gap-1 py-4 sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] sm:gap-6">
                    <dt className="font-semibold text-[#1c130c]">{w.name}</dt>
                    <dd>{w.what}</dd>
                  </div>
                ))}
              </dl>
            </Section>

            <Section id="cookies" title="Cookies">
              <p>
                The site only stores what it needs to keep you signed in and to remember your light or dark setting. There
                are no advertising or tracking cookies. Videos embedded from YouTube follow YouTube&apos;s own policy when
                you play them.
              </p>
            </Section>

            <Section id="how-long" title="How long we keep it">
              <p>
                Your profile stays while you are a member of the house. Event registrations and results are kept as part
                of the house&apos;s history. If you leave the house, your access is closed, but past records stay unless you
                ask us to remove them.
              </p>
            </Section>

            <Section id="choices" title="Your choices">
              <ul className="list-disc space-y-1.5 pl-5 marker:text-[#0f5e48]">
                <li>
                  See and change your details on your{" "}
                  <Link href="/dashboard/profile" className="kz-focus underline underline-offset-2 hover:text-[#0f5e48]">
                    profile
                  </Link>
                  , and turn your public profile on or off there.
                </li>
                <li>Ask us for a copy of what we keep about you.</li>
                <li>
                  Ask us to delete your account and personal details. We keep only what the house record needs, such as
                  event results.
                </li>
              </ul>
              <p>We answer requests within 30 days.</p>
            </Section>

            <Section id="contact" title="Contact">
              <p>
                Write to the house web team at{" "}
                <a href={`mailto:${CONTACT}`} className="kz-focus font-semibold underline underline-offset-2 hover:text-[#0f5e48]">
                  {CONTACT}
                </a>
                . If this page changes, we update the date at the top.
              </p>
            </Section>
          </div>
        </div>
      </main>
      <KzFooter />
    </div>
  );
}

import KzHeader from "@/components/kz/header/KzHeader";
import KzFooter from "@/components/kz/KzFooter";
import Photo from "@/components/kaziranga/Photo";
import { GrassAndTrees, RiverYear } from "@/components/kaziranga/Land";
import { HowItWasSaved, PeopleAndStories, ProtectIt, TheName, Visit } from "@/components/kaziranga/People";
import { BigFive, Birds, OtherLife } from "@/components/kaziranga/Wildlife";
import { BAND, Facts, LAND, Out, WRAP } from "@/components/kaziranga/parts";
import { CHECKED_ON, FACTS, SOURCES } from "@/lib/kaziranga/forest";
import { PHOTOS } from "@/lib/kaziranga/photos";

/** Where the page's jump links go, in its own order. */
const PARTS = [
  { id: "about", label: "What it is" },
  { id: "big-five", label: "The Big Five" },
  { id: "birds", label: "Birds" },
  { id: "river", label: "The river" },
  { id: "forest", label: "The forest" },
  { id: "history", label: "Its history" },
  { id: "protect", label: "Protect it" },
  { id: "visit", label: "Visit" },
];

/**
 * Kaziranga, the forest the house is named after: what it is, what lives
 * there, how the river runs its year, how it came to be protected, how to help
 * and how to visit. Reached from the home page's postcard. The facts and numbers are in
 * lib/kaziranga/forest.ts, the photos and their credits in photos.ts beside it.
 */
export default function ForestPage() {
  return (
    <div className="kz-font kz-paper min-h-screen bg-[#f5e9cf] text-[#1c130c] selection:bg-[#c8102e]/20">
      <KzHeader />
      <main>
        <header className="pt-[calc(var(--kz-header-h)+1.25rem)] md:pt-[calc(var(--kz-header-h)+1.75rem)]">
          <div className={`${WRAP} grid items-end gap-x-10 gap-y-3 pb-6 lg:grid-cols-[auto_minmax(0,1fr)] md:pb-8`}>
            <h1 className="kz-display text-[clamp(3.9rem,13vw,12rem)] leading-[0.9] text-[#0f5e48]">Kaziranga</h1>
            <p className="kz-lead max-w-md lg:pb-3">
              The forest our house is named after, and the home of the one-horned rhino. We can only look after what we know, so here is its story.
            </p>
          </div>
          <Photo photo={PHOTOS.flood} frame="none" first sizes="100vw" crop="aspect-[4/3] object-[12%_60%] md:aspect-[21/9] md:object-[50%_72%]" creditClass="px-5 sm:px-8 md:px-12" />
        </header>

        <nav aria-label="On this page" className={`${WRAP} mt-6 flex flex-wrap gap-x-7 md:mt-8`}>
          {PARTS.map((p) => (
            <a key={p.id} href={`#${p.id}`} className="kz-focus inline-flex min-h-11 items-center text-[1.08rem] hover:text-[#c8102e]">
              <span className="border-b-2 border-[#c8102e] pb-0.5">{p.label}</span>
            </a>
          ))}
        </nav>

        <section id="about" className={`${LAND} ${WRAP} ${BAND} grid gap-10 md:pt-14 lg:grid-cols-2 lg:gap-20`}>
          <div>
            <h2 className="kz-h2">What Kaziranga is</h2>
            <div className="kz-lead mt-6 max-w-[38rem] space-y-4 text-[#3d2f20]">
              <p>
                Kaziranga is a national park and tiger reserve in Assam, on the flat land beside the Brahmaputra river. It is a mix of elephant grass taller than a
                person, thick forest, marsh and shallow lakes that people here call <i>beels</i>.
              </p>
              <p>
                More one-horned rhinos live here than anywhere else on Earth. They share it with tigers, elephants, wild buffaloes, swamp deer and birds that fly in from
                the other side of the Himalayas.
              </p>
              <p>
                It began as a reserve forest in 1905, when very few rhinos were left. UNESCO calls it one of the last unmodified natural areas in the north-east of India.
              </p>
            </div>
          </div>
          <Facts items={FACTS} />
        </section>

        <BigFive />
        <OtherLife />
        <Birds />
        <RiverYear />
        <GrassAndTrees />
        <TheName />
        <HowItWasSaved />
        <PeopleAndStories />
        <ProtectIt />
        <Visit />

        <section className={`${WRAP} py-12 md:py-16`}>
          <h2 className="kz-serif text-[1.6rem]">Where this comes from</h2>
          <div className="kz-body mt-3 max-w-3xl space-y-3 text-[#3d2f20]">
            <p>
              The facts are from Wikipedia&apos;s articles on <Out href={SOURCES.park}>Kaziranga National Park</Out>, <Out href={SOURCES.history}>its history</Out> and each
              bird shown, put into our own words and checked on {CHECKED_ON}. The rhino count is from the <Out href={SOURCES.rhinoCount}>2022 census</Out>. The river
              dolphins and migration routes are from <Out href={SOURCES.unesco}>UNESCO</Out>, and the visiting season from <Out href={SOURCES.season}>Outlook Traveller</Out>.
              The advice under “What you can do” is our own.
            </p>
            <p>
              The words on this page may be reused under <Out href={SOURCES.licence}>CC BY-SA 4.0</Out>, the same licence as Wikipedia&apos;s. The photos are from Wikimedia
              Commons, resized and some cropped, each under the licence written below it.
            </p>
            <p>
              Kaziranga House is a student community and does not speak for the park. If you find a mistake,{" "}
              <Out href="https://www.instagram.com/kaziranga_iitm/">tell us on Instagram</Out> and we will correct it.
            </p>
          </div>
        </section>
      </main>
      <KzFooter under="#f5e9cf" />
    </div>
  );
}

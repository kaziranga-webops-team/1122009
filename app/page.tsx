import type { Metadata } from "next";
import KzHome from "@/components/home/KzHome";
import { latelyInTheHouse } from "@/components/home/lately/feed";
import { currentLeaders } from "@/components/council/council-page/utils";
import { getCouncil, getEvents, getSiteImages, getSiteSections } from "@/lib/content/server";
import { getHouseEvents } from "@/lib/events/houseEvents";

/** Made again at most every five minutes, or as soon as the portal changes what it shows. */
export const revalidate = 300;

export const metadata: Metadata = {
  title: { absolute: "Kaziranga House — IIT Madras BS Degree" },
  description:
    "Official website of Kaziranga House, IIT Madras BS Degree. Explore meetups, events, study resources, house council, the meme wall, and creative content from 5,000+ members.",
  alternates: { canonical: "/" },
};

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "Kaziranga House",
  description:
    "Kaziranga House is a student community at IIT Madras BS Degree programme with over 5,000 members. We organize meetups, events, and provide study resources.",
  url: "https://kaziranga-house.vercel.app",
  logo: "https://kaziranga-house.vercel.app/logo.png",
  sameAs: [
    "https://www.instagram.com/kaziranga_iitm/",
    "http://www.youtube.com/@KazirangaHouse",
    "https://www.linkedin.com/company/kaziranga-iitm",
    "https://linktr.ee/KazirangaHouseBS",
  ],
};

/** A part that cannot be read right now is left out; the page itself always opens. */
const orNone = <T,>(rows: Promise<T[]>) => rows.catch((): T[] => []);

export default async function Page() {
  const [images, sections, council, events, house] = await Promise.all([orNone(getSiteImages()), orNone(getSiteSections()), orNone(getCouncil()), orNone(getEvents()), orNone(getHouseEvents())]);
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
      />
      <KzHome
        images={Object.fromEntries(images.filter((i) => i.url).map((i) => [i.slot, { url: i.url, alt: i.alt }]))}
        hidden={sections.filter((s) => !s.visible).map((s) => s.section)}
        lately={latelyInTheHouse(house, events)}
        leaders={currentLeaders(council)}
      />
    </>
  );
}

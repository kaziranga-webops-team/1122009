import type { Metadata } from "next";
import { barItems } from "@/lib/content/announcementBarServer";
import EventsPage from "@/components/events/events-page/EventsPage";
import { keepLastGood } from "@/lib/content/lastGood";
import { getEvents } from "@/lib/content/server";

/** The page is remade once a minute, so its announcement card is there from the first paint, and its events come with it. */
export const revalidate = 60;

export const metadata: Metadata = {
  title: "Events — Guest Sessions, Aarohan & Curiosity Hour",
  description:
    "Browse all Kaziranga House events — guest sessions, Aarohan culturals, technicals, e-sports competitions, and curiosity hours at IIT Madras BS Degree.",
  alternates: { canonical: "/events" },
};

export default async function Page() {
  const [news, events] = await Promise.all([barItems("events"), keepLastGood(getEvents(), [])]);
  return <EventsPage news={news} initial={events} />;
}

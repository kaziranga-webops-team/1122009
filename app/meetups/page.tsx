import type { Metadata } from "next";
import MeetupsPage from "@/components/meetups/meetups-page/MeetupsPage";
import { keepLastGood } from "@/lib/content/lastGood";
import { getMeetups } from "@/lib/content/server";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Meetups — Kaziranga House across India",
  description:
    "Every Kaziranga House meetup on one map of India — from Agra and Kanpur to Bhubaneswar, Chennai and Jammu. Zoom into a state to see where members meet.",
  alternates: { canonical: "/meetups" },
};

/** The meetups come with the page, so nothing waits for a second trip to the server; the browser refreshes them after. */
export default async function Page() {
  return <MeetupsPage initial={await keepLastGood(getMeetups(), [])} />;
}

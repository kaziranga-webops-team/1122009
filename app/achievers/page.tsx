import type { Metadata } from "next";
import AchieversPage from "@/components/achievers/AchieversPage";
import { keepLastGood } from "@/lib/content/lastGood";
import { getAchievements } from "@/lib/content/server";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Achievers",
  description: "Kaziranga House members who won at Paradox, Margazhi and Savan, the festivals of the IIT Madras BS degree.",
  alternates: { canonical: "/achievers" },
};

/** The winners come with the page, so nothing moves while it loads. */
export default async function Page() {
  const wins = await keepLastGood(getAchievements(), []);
  return <AchieversPage wins={wins} />;
}

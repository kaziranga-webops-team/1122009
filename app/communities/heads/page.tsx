import type { Metadata } from "next";
import HeadsPage from "@/components/communities/heads/HeadsPage";
import { communityHeads } from "@/lib/communities/heads";
import { keepLastGood } from "@/lib/content/lastGood";
import { getCouncil } from "@/lib/content/server";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Community heads",
  description: "Meet the students who run Kaziranga House's internal communities, from coding and robotics to music, art, esports and debate.",
  alternates: { canonical: "/communities/heads" },
};

export default async function Page() {
  return <HeadsPage heads={communityHeads(await keepLastGood(getCouncil(), []))} />;
}

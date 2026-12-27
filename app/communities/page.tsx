import type { Metadata } from "next";
import CommunitiesPage from "@/components/communities/CommunitiesPage";
import { communityHeads } from "@/lib/communities/heads";
import { keepLastGood } from "@/lib/content/lastGood";
import { getCouncil } from "@/lib/content/server";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Communities",
  description:
    "The communities inside Kaziranga House — science, coding, cybersecurity, robotics, music and dance, art, photography, literature and theatre, esports, chess, quizzes, debate, finance, defence and spirituality.",
  alternates: { canonical: "/communities" },
};

/** The heads come with the page, so their bar is there at once and nothing moves down. */
export default async function Page() {
  return <CommunitiesPage heads={communityHeads(await keepLastGood(getCouncil(), []))} />;
}

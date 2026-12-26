import type { Metadata } from "next";
import CouncilPage from "@/components/council/council-page/CouncilPage";
import { keepLastGood } from "@/lib/content/lastGood";
import { getCouncil } from "@/lib/content/server";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "House Council — Student Leadership Team",
  description:
    "Meet the Kaziranga House Council at IIT Madras BS Degree — Upper House Council, Lower House Council, and specialized teams in WebOps, Graphics, Content, PR, Multimedia, and Event Management.",
  alternates: { canonical: "/council" },
};

/** The council comes with the page, so the first screen is there at once; the browser refreshes it after. */
export default async function Page() {
  const council = await keepLastGood(getCouncil(), []);
  return <CouncilPage initial={council} />;
}

import type { Metadata } from "next";
import HubOverview from "@/components/study/hub/HubOverview";
import { keepLastGood } from "@/lib/content/lastGood";
import { getIitmLinks } from "@/lib/content/server";

/** Remade every five minutes, with the official links as the portal has them now. */
export const revalidate = 300;

export const metadata: Metadata = {
  title: "Study zone",
  description:
    "Student handbooks, grading documents, important links, grade predictor, GPA and CGPA calculator and study help for IIT Madras BS students.",
  alternates: { canonical: "/study" },
};

export default async function Page() {
  return <HubOverview links={await keepLastGood(getIitmLinks(), [])} />;
}

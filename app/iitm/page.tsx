import type { Metadata } from "next";
import IitmCorner from "@/components/iitm/IitmCorner";
import { keepLastGood } from "@/lib/content/lastGood";
import { getIitmLinks } from "@/lib/content/server";

/** Remade every five minutes, with the official links as the portal has them now. */
export const revalidate = 300;

export const metadata: Metadata = {
  title: "IITM corner",
  description: "Every official IIT Madras BS link in one place: student portal, OPPE and exams, hall tickets, rules, grievances, student life and placements.",
  alternates: { canonical: "/iitm" },
};

export default async function Page() {
  return <IitmCorner links={await keepLastGood(getIitmLinks(), [])} />;
}

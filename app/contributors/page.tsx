import type { Metadata } from "next";
import ContributorsPage from "@/components/contributors/ContributorsPage";

export const metadata: Metadata = {
  title: "Contributors",
  description: "Kaziranga House members who help from outside the council: they take part in every event, win flagship events, guide juniors and take sessions.",
  alternates: { canonical: "/contributors" },
};

export default function Page() {
  return <ContributorsPage />;
}

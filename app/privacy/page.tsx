import type { Metadata } from "next";
import PrivacyPage from "@/components/legal/PrivacyPage";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "What Kaziranga House keeps about its members, who can see it, where it is kept, and how to have it removed.",
  alternates: { canonical: "/privacy" },
};

export default function Page() {
  return <PrivacyPage />;
}

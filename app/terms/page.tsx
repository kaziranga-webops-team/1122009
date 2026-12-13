import type { Metadata } from "next";
import TermsPage from "@/components/legal/TermsPage";

export const metadata: Metadata = {
  title: "Terms of use",
  description: "The simple rules for using the Kaziranga House website and member portal.",
  alternates: { canonical: "/terms" },
};

export default function Page() {
  return <TermsPage />;
}

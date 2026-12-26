import type { Metadata } from "next";
import ForestPage from "@/components/kaziranga/ForestPage";

export const metadata: Metadata = {
  title: "Kaziranga National Park",
  description: "The forest Kaziranga House is named after: its one-horned rhinos, the floods of the Brahmaputra, how it was saved and how to visit.",
  alternates: { canonical: "/kaziranga" },
};

export default function Page() {
  return <ForestPage />;
}

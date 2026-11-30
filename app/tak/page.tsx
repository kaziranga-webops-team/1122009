import type { Metadata } from "next";
import TakPage from "@/components/pages/TakPage";

export const metadata: Metadata = {
  title: "Kaziranga Tak — The House News Show & Meme Wall",
  description:
    "Watch Kaziranga Tak, the house news show from IIT Madras BS Degree students, and browse the meme wall: the memes and chat screenshots members share.",
  alternates: { canonical: "/tak" },
};

export default function Page() {
  return <TakPage />;
}

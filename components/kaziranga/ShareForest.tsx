"use client";

import { useEffect, useState } from "react";
import { Share2 } from "lucide-react";
import { shareLink } from "@/lib/core/share";

const SHARE = "Share this page";

/** Sends the page on; it says so on the button itself when the link was copied instead. */
export default function ShareForest() {
  const [says, setSays] = useState(SHARE);
  useEffect(() => {
    if (says === SHARE) return;
    const t = window.setTimeout(() => setSays(SHARE), 2500);
    return () => window.clearTimeout(t);
  }, [says]);
  const share = async () => {
    const how = await shareLink({ title: "Kaziranga National Park", text: "Rhinos, floods and rare birds: get to know Kaziranga, and why it needs protecting.", path: "/kaziranga" });
    if (how === "copied") setSays("Link copied");
    if (how === "failed") setSays("Could not share");
  };
  return (
    <button type="button" onClick={share} className="kz-focus inline-flex h-12 min-w-[12.5rem] items-center justify-center gap-2.5 rounded-[10px] bg-[#f6b51e] px-6 text-[1.05rem] font-bold text-[#1c130c] transition-colors hover:bg-[#ffc63d]">
      <Share2 size={19} aria-hidden />
      <span aria-live="polite">{says}</span>
    </button>
  );
}

"use client";

import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { swap } from "./constants";

export default function StateHead({
  name,
  count,
  onBack,
}: {
  name: string | null;
  count: number;
  onBack: () => void;
}) {
  return (
    <motion.div {...swap}>
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 font-semibold text-[#f6b51e] transition-colors hover:text-[#f5e9cf]"
      >
        <ArrowLeft size={14} /> All of India
      </button>
      <h1 className="kz-display kz-offset mt-4 text-[clamp(2.6rem,4.6vw,4.8rem)] text-[#f6b51e]" style={{ ["--offset" as string]: "#e2387a" }}>
        {name ?? "This state"}
        <span className="text-[#f5e9cf]">.</span>
      </h1>
      {!count && (
        <p className="kz-lead mt-5 max-w-md text-[#f5e9cf]/90">No meetups here yet. If you live here, yours could be the first pin.</p>
      )}
    </motion.div>
  );
}

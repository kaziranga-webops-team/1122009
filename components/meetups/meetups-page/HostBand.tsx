"use client";

import { ArrowRight } from "lucide-react";
import { JOIN_URL } from "@/components/kz/header/constants";

export default function HostBand() {
  return (
    <section className="kz-cloth bg-[#c8102e] text-[#f5e9cf]">
      <div className="mx-auto flex max-w-[90rem] flex-col items-start gap-8 px-5 py-16 sm:px-8 md:flex-row md:items-end md:justify-between md:px-12 md:py-20">
        <div>
          <h2 className="kz-h2 kz-offset max-w-[14ch] text-[#f6b51e]" style={{ ["--offset" as string]: "#1c130c" }}>Put your city on the map</h2>
          <p className="kz-lead mt-5 max-w-xl text-[#f5e9cf]/90">
            Every pin above started with one member asking who else lived nearby. Join the house and start the next one.
          </p>
        </div>
        <a href={JOIN_URL} target="_blank" rel="noopener noreferrer" className="kz-btn kz-focus shrink-0 bg-[#f6b51e] text-[#1c130c]">
          Join the house <ArrowRight size={18} />
        </a>
      </div>
    </section>
  );
}

"use client";

import { Check } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { communityBySlug } from "@/lib/communities/communities";
import type { JoinFormState } from "@/components/communities/join-community/useJoinForm";

/** After sending, like a Google Form's last page: it is in, and the way into the WhatsApp community. */
export default function JoinSent({ form, onClose }: { form: JoinFormState; onClose: () => void }) {
  const { name, communities, whatsapp } = form;
  const names = communities.map((x) => communityBySlug(x)?.name).filter(Boolean) as string[];
  const picked = new Intl.ListFormat("en", { type: "conjunction" }).format(names);
  return (
    <div className="flex flex-col items-start pt-6 md:pt-2" role="status">
      <span className="grid h-14 w-14 place-items-center rounded-full bg-[#0f5e48] text-white">
        <Check size={28} strokeWidth={2.5} aria-hidden="true" />
      </span>
      <h2 className="kz-serif mt-4 text-[1.9rem] leading-tight">Form sent, {name.trim().split(" ")[0]}</h2>
      {whatsapp ? (
        <>
          <p className="mt-2 max-w-lg text-[1.05rem] leading-relaxed text-[#4a3a29]">
            One step left: join the Kaziranga WhatsApp community. Inside it, open the {names.length > 1 ? "groups" : "group"} for <strong className="font-semibold text-[#1c130c]">{picked}</strong>.
          </p>
          <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="kz-btn kz-btn--forest mt-6 w-full justify-center sm:w-auto">
            <FaWhatsapp size={18} aria-hidden="true" /> Join the WhatsApp community
          </a>
          <p className="mt-3 text-[0.95rem] text-[#5e4a35]">The link also stays in My communities, in your portal.</p>
        </>
      ) : (
        <p className="mt-2 max-w-lg text-[1.05rem] leading-relaxed text-[#4a3a29]">
          The heads of <strong className="font-semibold text-[#1c130c]">{picked}</strong> have your answers and will add you on WhatsApp. You can see and edit them in the portal any time.
        </p>
      )}
      <div className="mt-6 flex flex-wrap gap-2.5">
        <a href="/dashboard/communities" className="kz-btn kz-btn--outline">
          My communities
        </a>
        <button type="button" onClick={onClose} className="kz-btn kz-btn--outline">
          Done
        </button>
      </div>
    </div>
  );
}

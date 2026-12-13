"use client";

import { Check } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { communityBySlug } from "@/lib/communities/communities";
import type { ShownCommunity } from "@/lib/portal/communityPages";
import type { JoinFormState } from "@/components/communities/join-community/useJoinForm";

/** After sending: who has the request, and the WhatsApp groups to join. */
export default function JoinSent({ c, form, onClose }: { c: ShownCommunity; form: JoinFormState; onClose: () => void }) {
  const { name, communities, links, redirect, setRedirect } = form;
  return (
    <div className="flex flex-col items-start pt-6 md:pt-2">
      <span className="grid h-14 w-14 place-items-center rounded-full text-white" style={{ background: "#0f5e48" }}>
        <Check size={28} strokeWidth={2.5} />
      </span>
      <h2 className="kz-serif mt-4 text-[1.9rem] leading-tight">You&apos;re in the queue, {name.split(" ")[0]}</h2>
      <p className="mt-2 text-[1rem] leading-relaxed text-[#4a3a29]">
        {communities.length > 1 ? `Your request went to ${communities.length} communities. ` : `${communityBySlug(communities[0])?.name ?? c.name}'s heads have your request. `}
        {redirect
          ? "Taking you to the WhatsApp group…"
          : communities.some((x) => links[x])
            ? "Join the groups below so you don't miss the next event."
            : "They'll add you to the group soon. You can see and edit your answers in the portal any time."}
      </p>
      <div className="mt-6 flex w-full flex-col gap-2.5 sm:w-auto">
        {communities
          .filter((x) => links[x])
          .map((x) => (
            <a key={x} href={links[x]} target="_blank" rel="noopener noreferrer" className="kz-btn kz-btn--forest justify-center">
              <FaWhatsapp size={17} aria-hidden="true" /> {communities.length > 1 ? `${communityBySlug(x)?.name} group` : redirect ? "Open WhatsApp now" : "Join the WhatsApp group"}
            </a>
          ))}
        <div className="flex flex-wrap gap-2.5">
          {redirect && (
            <button type="button" onClick={() => setRedirect(null)} className="kz-btn kz-btn--outline">
              Stay here
            </button>
          )}
          <a href="/dashboard/communities" className="kz-btn kz-btn--outline">
            My communities
          </a>
          <button type="button" onClick={onClose} className="kz-btn kz-btn--outline">
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

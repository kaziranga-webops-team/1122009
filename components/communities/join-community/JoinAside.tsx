"use client";

import CommunityPatch from "@/components/communities/CommunityPatch";
import type { ShownCommunity } from "@/lib/portal/communityPages";

/** Left of the form on laptops: what you are joining and what happens next. */
export default function JoinAside({ c, accent }: { c: ShownCommunity; accent: string }) {
  return (
    <div className="hidden md:sticky md:top-0 md:block md:pt-2">
      <div className="relative overflow-hidden rounded-[16px] p-6 text-center" style={{ background: c.bg, color: c.ink }}>
        <span aria-hidden="true" className="absolute inset-[8px] rounded-[8px] border-[1.5px] border-current opacity-40" />
        <CommunityPatch c={c} size={88} className="relative" />
        <p className="kz-serif relative mt-4 text-[1.6rem] leading-tight">{c.name}</p>
        <p className="relative mt-1 text-[0.95rem] opacity-90">{c.focus}</p>
      </div>
      <ol className="mt-5 hidden space-y-3 text-[0.92rem] text-[#4a3a29] md:block">
        {["Send this form.", "The community's heads look at it.", c.joinUrl ? "Join the WhatsApp group to start." : "They add you to the group."].map((t, i) => (
          <li key={t} className="flex gap-3">
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-[0.8rem] font-bold text-white" style={{ background: accent }}>
              {i + 1}
            </span>
            {t}
          </li>
        ))}
      </ol>
    </div>
  );
}

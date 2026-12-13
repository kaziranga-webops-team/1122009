"use client";

import { communityBySlug } from "@/lib/communities/communities";
import { DECLARATIONS } from "@/lib/communities/communityJoin";
import { Err } from "@/components/communities/join-community/Field";
import type { JoinFormState } from "@/components/communities/join-community/useJoinForm";

/** Step 3: a summary of the answers and the house's declarations to agree to. */
export default function StepConfirm({ form }: { form: JoinFormState }) {
  const { name, region, phone, communities, declarations, setDeclarations, errors } = form;
  return (
    <>
      <dl className="grid grid-cols-1 gap-x-6 gap-y-2.5 rounded-[16px] bg-[#1c130c]/[0.04] p-4 text-[0.92rem] sm:grid-cols-2">
        {[
          ["Name", name],
          ["Region", region],
          ["WhatsApp", phone],
          ["Joining", communities.map((x) => communityBySlug(x)?.name).join(", ")],
        ].map(([k, v]) => (
          <div key={k} className="min-w-0">
            <dt className="text-[0.8rem] text-[#5e4a35]">{k}</dt>
            <dd className="truncate font-semibold text-[#1c130c]">{v || "—"}</dd>
          </div>
        ))}
      </dl>
      <fieldset className="space-y-2.5">
        <legend className="mb-2.5 text-[0.92rem] font-semibold text-[#1c130c]">Declaration</legend>
        {DECLARATIONS.map((d, i) => (
          <label
            key={i}
            className={`flex cursor-pointer gap-3 rounded-[12px] border p-3 text-[0.86rem] sm:p-3.5 sm:text-[0.88rem] leading-snug transition-colors duration-200 ${
              declarations[i] ? "border-[#0f5e48]/40 bg-[#0f5e48]/[0.06]" : "border-[#1c130c]/15 bg-white hover:border-[#1c130c]/35"
            }`}
          >
            <input
              id={i === 0 ? "join-declarations" : undefined}
              type="checkbox"
              checked={declarations[i]}
              onChange={(e) => setDeclarations((ds) => ds.map((v, j) => (j === i ? e.target.checked : v)))}
              className="mt-0.5 h-5 w-5 shrink-0 accent-[#0f5e48]"
            />
            <span className="text-[#4a3a29]">{d}</span>
          </label>
        ))}
        <Err id="join-declarations-err" text={errors.declarations} />
      </fieldset>
    </>
  );
}

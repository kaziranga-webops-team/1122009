"use client";

import { Check, Lock } from "lucide-react";
import { COMMUNITIES } from "@/lib/communities/communities";
import { JOIN_REGIONS } from "@/lib/communities/communityJoin";
import { inputCls } from "@/components/communities/join-community/constants";
import { Err, Label } from "@/components/communities/join-community/Field";
import type { JoinFormState } from "@/components/communities/join-community/useJoinForm";

/** Step 1: email, name, region, WhatsApp number and the communities to join. */
export default function StepYou({ form }: { form: JoinFormState }) {
  const { user, name, setName, errors, lockedRegion, region, setRegion, phone, setPhone, communities, setCommunities, accent } = form;
  return (
    <>
      <div>
        <Label>Email</Label>
        <p className="flex h-12 items-center truncate rounded-[12px] bg-[#1c130c]/[0.05] px-4 text-[1rem] text-[#4a3a29]">{user?.email}</p>
      </div>

      <div>
        <Label htmlFor="join-name">Full name</Label>
        <input id="join-name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" aria-invalid={!!errors.name} aria-describedby="join-name-err" className={inputCls} />
        <Err id="join-name-err" text={errors.name} />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <Label htmlFor={lockedRegion ? undefined : "join-region"}>
            Region{lockedRegion ? " (from house sheet)" : ""}
          </Label>
          {lockedRegion ? (
            <p className="flex h-12 items-center justify-between gap-2 truncate rounded-[12px] bg-[#1c130c]/[0.05] px-4 text-[1rem] text-[#4a3a29]">
              <span className="truncate">{lockedRegion}</span>
              <Lock size={15} className="shrink-0 text-[#5e4a35]/70" aria-hidden="true" />
            </p>
          ) : (
            <select id="join-region" value={region} onChange={(e) => setRegion(e.target.value)} aria-invalid={!!errors.region} aria-describedby="join-region-err" className={`${inputCls} appearance-none bg-[length:16px] bg-[right_1rem_center] bg-no-repeat pr-10`} style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%231c130c' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")" }}>
              <option value="">Choose</option>
              {JOIN_REGIONS.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          )}
          <Err id="join-region-err" text={errors.region} />
        </div>
        <div>
          <Label htmlFor="join-phone">WhatsApp number</Label>
          <input id="join-phone" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="98765 43210" aria-invalid={!!errors.phone} aria-describedby="join-phone-err" className={inputCls} />
          <Err id="join-phone-err" text={errors.phone} />
        </div>
      </div>

      <fieldset className="border-t border-[#1c130c]/10 pt-5">
        <legend className="pt-5 text-[1.05rem] font-semibold text-[#1c130c]">Communities to join</legend>
        <p className="mb-3 mt-0.5 text-[0.92rem] text-[#5e4a35]">Pick as many as you like.</p>
        <div id="join-communities" tabIndex={-1} role="group" aria-label="Communities to join" className="flex flex-wrap gap-2 outline-none">
          {COMMUNITIES.map((o) => {
            const on = communities.includes(o.slug);
            return (
              <button
                key={o.slug}
                type="button"
                role="checkbox"
                aria-checked={on}
                onClick={() => setCommunities((cs) => (on ? cs.filter((x) => x !== o.slug) : [...cs, o.slug]))}
                title={o.focus}
                className={`kz-focus inline-flex min-h-11 max-w-full items-center gap-2 rounded-full border py-1 pl-1 pr-3.5 text-[0.9rem] font-semibold transition-colors duration-200 ${
                  on ? "border-transparent text-white" : "border-[#1c130c]/20 bg-white text-[#1c130c] hover:border-[#1c130c]/45"
                }`}
                style={on ? { background: accent } : undefined}
              >
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full" style={{ background: o.bg, color: o.ink }}>
                  {on ? <Check size={15} aria-hidden="true" /> : <o.Icon size={15} aria-hidden="true" />}
                </span>
                <span className="truncate">{o.name}</span>
              </button>
            );
          })}
        </div>
        <Err id="join-communities-err" text={errors.communities} />
      </fieldset>
    </>
  );
}

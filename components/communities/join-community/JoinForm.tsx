"use client";

import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import CommunityPatch from "@/components/communities/CommunityPatch";
import type { ShownCommunity } from "@/lib/portal/communityPages";
import { HOUSE, STEPS } from "@/components/communities/join-community/constants";
import JoinAside from "@/components/communities/join-community/JoinAside";
import JoinSent from "@/components/communities/join-community/JoinSent";
import StepConfirm from "@/components/communities/join-community/StepConfirm";
import StepInterests from "@/components/communities/join-community/StepInterests";
import StepYou from "@/components/communities/join-community/StepYou";
import { useJoinForm } from "@/components/communities/join-community/useJoinForm";

/** The join form in three steps; also opened from the portal's My communities page to edit answers. */
export function JoinForm({ c: given, onClose }: { c?: ShownCommunity; onClose: () => void }) {
  const c = given ?? HOUSE;
  const form = useJoinForm(c);
  const { accent, state, submit, step, already, headingRef, serverError, go } = form;

  const ring = { ["--ring" as string]: `${accent}33` };

  return (
    <>
      <JoinAside c={c} accent={accent} />

      {state === "sent" ? (
        <JoinSent c={c} form={form} onClose={onClose} />
      ) : (
        <form onSubmit={submit} noValidate className="min-w-0 space-y-5 pt-1 md:pt-2" style={ring}>
          <div>
            {/* phones: a small badge instead of the big card beside the form */}
            <div className="mb-4 flex items-center gap-3 md:hidden">
              <CommunityPatch c={c} size={44} />
              <span className="min-w-0">
                <span className="kz-serif block truncate text-[1.2rem] leading-tight">{c.name}</span>
                <span className="block truncate text-[0.85rem] text-[#5e4a35]">{c.focus}</span>
              </span>
            </div>
            <h2 ref={headingRef} tabIndex={-1} className="kz-serif text-[1.7rem] leading-tight outline-none">
              {STEPS[step].heading}
            </h2>
            <p className="mt-1 text-[0.95rem] text-[#5e4a35]">
              {step === 0 && already ? "You've joined before, so your last answers are filled in. Change anything and send again." : STEPS[step].line}
            </p>
            <p className="mt-4 text-[0.9rem] font-semibold" style={{ color: accent }}>
              Step {step + 1} of 3 · {STEPS[step].title}
            </p>
            <div className="mt-2 grid grid-cols-3 gap-1.5" aria-hidden="true">
              {STEPS.map((_, i) => (
                <span key={i} className="h-1.5 rounded-full transition-colors duration-300" style={{ background: i <= step ? accent : "rgba(28,19,12,0.12)" }} />
              ))}
            </div>
          </div>

          {step === 0 && <StepYou form={form} />}

          {step === 1 && <StepInterests form={form} />}

          {step === 2 && <StepConfirm form={form} />}

          {serverError && (
            <p role="alert" className="rounded-[12px] bg-[#c8102e]/[0.08] p-3.5 text-[0.92rem] font-medium text-[#c8102e]">
              {serverError}
            </p>
          )}

          <div className="flex flex-col-reverse gap-2.5 pt-1 sm:flex-row sm:items-center">
            {step > 0 && (
              <button type="button" onClick={() => go(step - 1)} className="kz-btn kz-btn--outline w-full justify-center sm:w-auto">
                <ArrowLeft size={16} /> Back
              </button>
            )}
            <button type="submit" disabled={state === "sending"} className="kz-btn kz-btn--red w-full justify-center disabled:opacity-70 sm:w-auto">
              {state === "sending" ? <Loader2 size={17} className="animate-spin" /> : null}
              {step < 2 ? "Next" : state === "sending" ? "Sending" : already ? "Update my answers" : "Send request"}
              {state !== "sending" && <ArrowRight size={16} />}
            </button>
          </div>
        </form>
      )}
    </>
  );
}

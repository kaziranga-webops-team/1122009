"use client";

import { communityBySlug } from "@/lib/communities/communities";
import { COMMUNITY_QUESTIONS } from "@/lib/communities/communityJoin";
import Choices from "@/components/communities/join-community/Choices";
import { inputCls } from "@/components/communities/join-community/constants";
import { Err, Label } from "@/components/communities/join-community/Field";
import type { JoinFormState } from "@/components/communities/join-community/useJoinForm";

/** Step 2: each community's interest questions, the ticked ones first. */
export default function StepInterests({ form }: { form: JoinFormState }) {
  const { groups, communities, accent, extra, setExtra, errors } = form;
  return (
    <div className="space-y-6">
      {groups.map((g) => {
        const forPicked = communities.includes(g.slug);
        return (
          <section
            key={g.slug}
            aria-label={g.title}
            className={`space-y-4 rounded-[16px] border p-3.5 transition-colors sm:p-4 duration-200 ${forPicked ? "border-[#1c130c]/20 bg-white" : "border-[#1c130c]/10 bg-[#1c130c]/[0.02]"}`}
          >
            <p className="flex items-center justify-between gap-3 text-[0.95rem] font-semibold text-[#1c130c]">
              {g.title}
              {forPicked && <span className="rounded-full px-2.5 py-1 text-[0.75rem] font-semibold text-white" style={{ background: accent }}>{communityBySlug(g.slug)?.name}</span>}
            </p>
            {(COMMUNITY_QUESTIONS[g.slug] ?? []).map((q) => (
              <div key={q.id}>
                <Label htmlFor={q.options ? undefined : `join-${q.id}`}>{q.label}</Label>
                {q.options ? (
                  <Choices field={q} value={extra[q.id]} accent={accent} onChange={(v) => setExtra((x) => ({ ...x, [q.id]: v }))} />
                ) : (
                  <input
                    id={`join-${q.id}`}
                    type={q.type === "url" ? "url" : "text"}
                    inputMode={q.type === "url" ? "url" : undefined}
                    value={extra[q.id] as string}
                    placeholder={q.placeholder}
                    onChange={(e) => setExtra((x) => ({ ...x, [q.id]: e.target.value }))}
                    aria-invalid={!!errors[q.id]}
                    className={inputCls}
                  />
                )}
                <Err id={`join-${q.id}-err`} text={errors[q.id]} />
              </div>
            ))}
          </section>
        );
      })}
    </div>
  );
}

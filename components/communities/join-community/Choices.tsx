"use client";

import { Check } from "lucide-react";
import type { JoinField } from "@/lib/communities/communityJoin";

/** A row of pill choices: radio (one) or checkboxes (several). */
export default function Choices({ field, value, onChange, accent }: { field: JoinField; value: string | string[]; onChange: (v: string | string[]) => void; accent: string }) {
  const multi = field.type === "checkboxes";
  const picked = multi ? (value as string[]) : [value as string];
  const scale = field.type === "scale";
  return (
    <div>
      <div role={multi ? "group" : "radiogroup"} aria-label={field.label} className={scale ? "grid grid-cols-5 gap-2 sm:grid-cols-10" : "flex flex-wrap gap-2"}>
        {field.options!.map((o) => {
          const on = picked.includes(o);
          return (
            <button
              key={o}
              type="button"
              role={multi ? "checkbox" : "radio"}
              aria-checked={on}
              onClick={() => onChange(multi ? (on ? picked.filter((p) => p !== o) : [...picked, o]) : on ? "" : o)}
              className={`kz-focus inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border px-4 text-[0.92rem] font-semibold transition-colors duration-200 ${
                on ? "border-transparent text-white" : "border-[#1c130c]/20 bg-white text-[#1c130c] hover:border-[#1c130c]/50"
              } ${scale ? "px-0" : ""}`}
              style={on ? { background: accent } : undefined}
            >
              {on && !scale && <Check size={15} aria-hidden="true" />}
              {o}
            </button>
          );
        })}
      </div>
      {field.ends && (
        <div className="mt-1.5 flex justify-between text-[0.8rem] text-[#5e4a35]">
          <span>{field.ends[0]}</span>
          <span>{field.ends[1]}</span>
        </div>
      )}
    </div>
  );
}

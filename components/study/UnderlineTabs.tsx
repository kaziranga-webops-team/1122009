"use client";

import { motion, useReducedMotion } from "framer-motion";

/**
 * The Study zone's plain tabs: names in a row with a hairline under them and
 * a red underline under the chosen one. Equal widths up to `cols`, so they
 * fit a phone without scrolling sideways. Used for the level on Notes and
 * YouTube channels, and the degree on Revision sessions.
 */
export default function UnderlineTabs<T extends string>({
  id,
  label,
  options,
  value,
  onChange,
}: {
  /** Keeps each row's underline animating on its own. */
  id: string;
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const reduce = useReducedMotion();
  return (
    <div
      role="group"
      aria-label={label}
      className="grid border-b border-[#1c130c]/12 sm:inline-grid"
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))`, minWidth: options.length > 2 ? "min(100%, 24rem)" : undefined }}
    >
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.value)}
            className={`kz-focus relative truncate px-3 pb-3 pt-1 text-[0.98rem] font-semibold transition-colors ${
              on ? "text-[#1c130c]" : "text-[#5e4a35]/75 hover:text-[#1c130c]"
            }`}
          >
            {o.label}
            {on && (
              <motion.span
                layoutId={`${id}-line`}
                transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 480, damping: 38 }}
                className="absolute inset-x-3 -bottom-px h-[3px] rounded-full bg-[#c8102e]"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}

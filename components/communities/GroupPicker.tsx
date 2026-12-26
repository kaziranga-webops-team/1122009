"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { COMMUNITIES, GROUPS, type CommunityGroup } from "@/lib/communities/communities";

export type Group = "all" | CommunityGroup;

const OPTIONS: { value: Group; label: string; count: number }[] = [
  { value: "all", label: "All", count: COMMUNITIES.length },
  ...GROUPS.map((g) => ({ ...g, count: COMMUNITIES.filter((c) => c.group === g.value).length })),
];

/**
 * Which kind of community to show: a dropdown as tall as the Join button it
 * stands beside. Arrow keys move through it, Escape or a tap outside closes it.
 */
export default function GroupPicker({ value, onChange, className = "" }: { value: Group; onChange: (g: Group) => void; className?: string }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const current = OPTIONS.find((o) => o.value === value) ?? OPTIONS[0];

  useEffect(() => {
    if (!open) return;
    list.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus({ preventScroll: true });
    const outside = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  const close = () => {
    setOpen(false);
    button.current?.focus({ preventScroll: true });
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape" && open) return close();
    if (e.key === "Tab") return setOpen(false);
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    if (!open) return setOpen(true);
    const rows = [...(list.current?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])];
    const at = rows.indexOf(document.activeElement as HTMLElement);
    rows[(at + (e.key === "ArrowDown" ? 1 : -1) + rows.length) % rows.length]?.focus();
  };

  return (
    <div ref={box} onKeyDown={onKeyDown} className={`relative ${className}`}>
      <button
        ref={button}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Show: ${current.label}`}
        className="kz-focus flex h-12 w-full items-center gap-2 rounded-[10px] border border-[#1c130c]/45 bg-[#fffaf0] pl-3.5 pr-3 text-left text-[0.94rem] font-semibold transition-colors hover:border-[#1c130c] sm:pl-4 sm:text-[0.98rem]"
      >
        <span className="min-w-0 flex-1 truncate">{current.label}</span>
        <ChevronDown size={17} aria-hidden="true" className={`shrink-0 text-[#5e4a35] transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div
          ref={list}
          role="listbox"
          aria-label="Kind of community"
          className="kz-pop absolute left-0 top-full z-30 mt-2 w-max min-w-full rounded-[12px] border border-[#1c130c]/15 bg-[#fffaf0] p-1.5 shadow-[0_24px_44px_-22px_rgba(28,19,12,0.55)]"
        >
          {OPTIONS.map((o) => {
            const on = o.value === value;
            return (
              <button
                key={o.value}
                type="button"
                role="option"
                aria-selected={on}
                onClick={() => {
                  onChange(o.value);
                  close();
                }}
                className={`kz-focus flex min-h-11 w-full items-center gap-3 rounded-[8px] px-3 text-left text-[0.98rem] ${on ? "bg-[#0f5e48] font-semibold text-[#f5e9cf]" : "hover:bg-[#1c130c]/[0.06]"}`}
              >
                <span className="flex-1">{o.label}</span>
                {on ? <Check size={16} aria-hidden="true" /> : <span className="tabular-nums text-[#5e4a35]">{o.count}</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

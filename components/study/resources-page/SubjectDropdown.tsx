"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, Library, Search } from "lucide-react";
import { formatSubjectTitle, getSubjectShortName } from "@/lib/study/subjects";
import { SOFT } from "./constants";

export default function SubjectDropdown({
  subjects,
  counts,
  total,
  value,
  onChange,
}: {
  subjects: string[];
  counts: Record<string, number>;
  total: number;
  value: string;
  onChange: (subject: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = () => {
      setOpen(false);
      setQuery("");
    };
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const q = query.trim().toLowerCase();
  const shown = q
    ? subjects.filter((s) => s.toLowerCase().includes(q) || getSubjectShortName(s).toLowerCase().includes(q))
    : subjects;
  const isAll = value === "All";

  const choose = (s: string) => {
    onChange(s);
    setOpen(false);
    setQuery("");
  };

  const row = (selected: boolean, muted = false) =>
    `flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-[0.86rem] transition-colors ${
      selected
        ? "bg-[#0f5e48]/10 font-semibold text-[#0f5e48]"
        : muted
          ? "text-[#5e4a35]/70 hover:bg-[#1c130c]/5"
          : "text-[#1c130c]/80 hover:bg-[#1c130c]/5 hover:text-[#1c130c]"
    }`;

  return (
    <div ref={ref} className="relative w-full shrink-0 sm:w-60">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`kz-focus flex h-10 w-full items-center gap-2.5 rounded-full border bg-[#fffaf0] px-4 text-left text-[0.88rem] transition-colors ${
          open ? "border-[#0f5e48]" : "border-[#1c130c]/15 hover:border-[#1c130c]/35"
        }`}
      >
        <Library size={17} className={`shrink-0 ${isAll ? "text-[#5e4a35]" : "text-[#0f5e48]"}`} />
        <span className={`flex-1 truncate ${isAll ? "font-medium text-[#5e4a35]" : "font-semibold text-[#1c130c]"}`}>
          {isAll ? "All subjects" : formatSubjectTitle(value)}
        </span>
        <ChevronDown size={15} className={`shrink-0 text-[#5e4a35] transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, transition: { duration: 0.12 } }}
            transition={{ duration: 0.22, ease: SOFT }}
            className="absolute left-0 top-full z-30 mt-2 w-full min-w-[19rem] origin-top rounded-[1.25rem] border border-[#1c130c]/10 bg-[#f5e9cf] p-2 shadow-[0_24px_48px_-24px_rgba(28,19,12,0.45)]"
          >
            <label className="mb-1.5 flex items-center gap-2 rounded-xl bg-[#ebd9b2] px-3">
              <Search size={14} className="shrink-0 text-[#5e4a35]" />
              <span className="sr-only">Search subjects</span>
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name or code, e.g. MLT"
                className="h-10 w-full bg-transparent text-[0.86rem] text-[#1c130c] outline-none placeholder:text-[#5e4a35]/70"
              />
            </label>
            <div role="listbox" aria-label="Subjects" data-lenis-prevent className="max-h-72 space-y-0.5 overflow-y-auto overscroll-contain">
              <button type="button" role="option" aria-selected={isAll} onClick={() => choose("All")} className={row(isAll)}>
                <span className="flex-1">All subjects</span>
                <span className="tabular-nums text-[#5e4a35]">{total}</span>
              </button>
              {shown.map((s) => {
                const selected = value.toLowerCase() === s.toLowerCase();
                const count = counts[s] ?? 0;
                const full = formatSubjectTitle(s);
                const short = getSubjectShortName(s);
                return (
                  <button key={s} type="button" role="option" aria-selected={selected} onClick={() => choose(s)} className={row(selected, count === 0)}>
                    <span className="flex-1 truncate">{full}</span>
                    {short && short !== full && (
                      <span className="shrink-0 rounded-md bg-[#1c130c]/8 px-1.5 py-0.5 text-[0.68rem] font-bold text-[#5e4a35]">{short}</span>
                    )}
                    <span className="w-5 shrink-0 text-right tabular-nums text-[#5e4a35]">{count}</span>
                    {selected && <Check size={13} className="shrink-0" />}
                  </button>
                );
              })}
              {shown.length === 0 && <p className="py-6 text-center text-[0.86rem] text-[#5e4a35]">No subject matches &ldquo;{query}&rdquo;</p>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

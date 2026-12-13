"use client";

import { Suspense, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { LayoutGrid, List, Search, X } from "lucide-react";
import { Segmented } from "@/components/kz/PageHero";
import { LEVELS, SUBJECTS, findSubjectLevel, formatSubjectTitle, getSubjectShortName, isLevel, type Level } from "@/lib/study/subjects";
import { SOFT } from "./constants";
import EmptyState from "./EmptyState";
import ResourceCard from "./ResourceCard";
import SubjectDropdown from "./SubjectDropdown";
import type { ViewMode } from "./types";
import { useResources } from "./useResources";

function ResourcesContent() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const reduce = useReducedMotion();

  const paramSubject = params.get("subject");
  const paramLevel = params.get("level");
  const initialLevel: Level = isLevel(paramLevel) ? paramLevel : (paramSubject && findSubjectLevel(paramSubject)) || "Foundation";

  const [level, setLevel] = useState<Level>(initialLevel);
  const [subject, setSubject] = useState(paramSubject || "All");
  const [query, setQuery] = useState(params.get("search") || "");
  const [view, setView] = useState<ViewMode>("grid");

  const syncUrl = (lvl: Level, subj: string, search = query) => {
    const next = new URLSearchParams();
    if (lvl !== "Foundation") next.set("level", lvl);
    if (subj !== "All") next.set("subject", subj);
    if (search.trim()) next.set("search", search.trim());
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const resources = useResources();
  const levelResources = useMemo(() => resources.filter((r) => r.level === level), [resources, level]);

  const subjects = useMemo(() => {
    const names = new Set(SUBJECTS[level]);
    levelResources.forEach((r) => names.add(r.subject));
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [level, levelResources]);

  const counts = useMemo(() => {
    const m: Record<string, number> = {};
    levelResources.forEach((r) => (m[r.subject] = (m[r.subject] ?? 0) + 1));
    return m;
  }, [levelResources]);

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    return levelResources.filter((r) => {
      if (subject !== "All" && r.subject.toLowerCase() !== subject.toLowerCase()) return false;
      if (!q) return true;
      return [r.title, r.author ?? "", r.subject, getSubjectShortName(r.subject), ...(r.tags ?? [])].some((s) => s.toLowerCase().includes(q));
    });
  }, [levelResources, subject, query]);

  const pickLevel = (lvl: Level) => {
    setLevel(lvl);
    setSubject("All");
    syncUrl(lvl, "All");
  };
  const pickSubject = (subj: string) => {
    setSubject(subj);
    syncUrl(level, subj);
  };
  const reset = () => {
    setQuery("");
    setSubject("All");
    syncUrl(level, "All", "");
  };

  const subjectLabel = subject !== "All" ? getSubjectShortName(subject) || formatSubjectTitle(subject) : "";
  const viewButton = (mode: ViewMode, label: string, Icon: typeof List) => (
    <button
      type="button"
      onClick={() => setView(mode)}
      aria-pressed={view === mode}
      aria-label={label}
      title={label}
      className={`kz-focus grid h-9 w-9 place-items-center rounded-full transition-colors ${
        view === mode ? "bg-[#0f5e48] text-[#f5e9cf]" : "text-[#5e4a35] hover:text-[#1c130c]"
      }`}
    >
      <Icon size={16} />
    </button>
  );

  return (
    <>
      <section className="space-y-6 pb-24 pt-6 lg:pt-8 md:pb-32">
        {/* The title on the left, the level beside it on the right. */}
        <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
          <div className="min-w-0">
            <h1 className="kz-serif text-[clamp(2rem,4vw,3rem)] leading-none">Notes</h1>
            <p className="kz-body mt-2 max-w-2xl text-[#5e4a35]">Notes, past papers and cheat sheets for every subject. Pick your level, then your subject.</p>
          </div>
          <Segmented
            id="resources-level"
            value={level}
            onChange={pickLevel}
            options={LEVELS.map((l) => ({ label: l, value: l, count: resources.filter((r) => r.level === l).length }))}
          />
        </header>

        {/* One slim row: subject, search, then the count and the view. Wraps rather than overflowing. */}
        <div className="flex flex-wrap items-center gap-3">
          <SubjectDropdown subjects={subjects} counts={counts} total={levelResources.length} value={subject} onChange={pickSubject} />

          <label className="flex h-10 min-w-[12rem] flex-1 items-center gap-2.5 rounded-full border border-[#1c130c]/15 bg-[#fffaf0] px-4 transition-colors focus-within:border-[#0f5e48] sm:max-w-[22rem]">
            <Search size={16} className="shrink-0 text-[#5e4a35]" />
            <span className="sr-only">Search resources</span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onBlur={() => syncUrl(level, subject)}
              placeholder="Search by title, topic or tag"
              className="h-full w-full min-w-0 bg-transparent text-[0.9rem] text-[#1c130c] outline-none placeholder:text-[#5e4a35]/70"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  syncUrl(level, subject, "");
                }}
                aria-label="Clear search"
                className="kz-focus grid h-7 w-7 shrink-0 place-items-center rounded-full text-[#5e4a35] hover:bg-[#1c130c]/5 hover:text-[#1c130c]"
              >
                <X size={14} />
              </button>
            )}
          </label>

          <div className="ml-auto flex shrink-0 items-center gap-3">
            <span aria-live="polite" className="whitespace-nowrap text-[0.85rem] font-semibold tabular-nums text-[#5e4a35]">
              {filtered.length} {filtered.length === 1 ? "resource" : "resources"}
            </span>
            <div className="flex items-center gap-0.5 rounded-full border border-[#1c130c]/10 bg-[#fffaf0] p-1">
              {viewButton("grid", "Grid view", LayoutGrid)}
              {viewButton("list", "List view", List)}
            </div>
          </div>
        </div>

        {subject !== "All" && (
          <div className="flex flex-wrap items-end justify-between gap-2 px-1 pt-2">
            <div className="min-w-0">
              <h2 className="kz-serif text-[1.6rem]">{subjectLabel} notes</h2>
              <p className="truncate text-[0.85rem] text-[#5e4a35]">
                {formatSubjectTitle(subject)} · {level}
              </p>
            </div>
            <button
              type="button"
              onClick={() => pickSubject("All")}
              className="kz-focus inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[0.85rem] font-semibold text-[#5e4a35] transition-colors hover:bg-[#1c130c]/5 hover:text-[#1c130c]"
            >
              <X size={13} /> Show all subjects
            </button>
          </div>
        )}

        {filtered.length === 0 ? (
          <EmptyState
            title={query ? `Nothing matches “${query}”` : subjectLabel ? `No ${subjectLabel} notes yet` : `No ${level.toLowerCase()} notes yet`}
            body={
              levelResources.length === 0
                ? "Notes and study material for this level are being collected and will appear here."
                : query
                  ? "Try a shorter word, or search across all subjects."
                  : "Other subjects at this level have material you can browse."
            }
            onReset={query || subject !== "All" ? reset : undefined}
          />
        ) : (
          <motion.ul
            layout={!reduce}
            className={view === "grid" ? "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" : "grid grid-cols-1 gap-2.5"}
          >
            <AnimatePresence mode="popLayout">
              {filtered.map((r, i) => (
                <motion.li
                  key={r.id}
                  layout={!reduce}
                  initial={reduce ? false : { opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, transition: { duration: 0.12 } }}
                  transition={{ duration: 0.45, delay: Math.min(i, 12) * 0.03, ease: SOFT }}
                >
                  <ResourceCard resource={r} view={view} showSubject={subject === "All"} />
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
        )}
      </section>
    </>
  );
}

export default function ResourcesPage() {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <ResourcesContent />
    </Suspense>
  );
}

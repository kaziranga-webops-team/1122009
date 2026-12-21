"use client";

import LevelPicker from "@/components/study/resources-page/LevelPicker";

import { useState, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { ArrowUpRight, BookOpenText, FileText, Library, ListVideo, Play, Search, X, Youtube } from "lucide-react";
import { Segmented } from "@/components/kz/PageHero";
import { ToolLink, card } from "@/components/study/hub/parts";
import { RECOMMENDED_BOOKS } from "@/lib/study/hub";
import { useCourseChannels, type CourseChannel } from "@/lib/study/iitm";
import { useFeed } from "@/lib/core/feeds";
import type { ChannelPreview } from "@/lib/media/youtubePreview";
import { LEVELS, SUBJECTS, formatSubjectTitle, getSubjectShortName, type Level } from "@/lib/study/subjects";
import CdnImage from "@/components/shared/CdnImage";

const plural = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;

/**
 * Level switch and subject search, then one list grouped by subject. Subjects
 * with nothing added stay out of the way unless asked for (or searched).
 */
function SubjectBrowser({
  noun,
  icon: Icon,
  countFor,
  renderItems,
}: {
  noun: string;
  icon: LucideIcon;
  countFor: (subject: string) => number;
  renderItems: (subject: string) => ReactNode;
}) {
  const [level, setLevel] = useState<Level>("Foundation");
  const [query, setQuery] = useState("");
  const [showEmpty, setShowEmpty] = useState(false);

  const sorted = [...SUBJECTS[level]].sort((a, b) => a.localeCompare(b));
  const total = sorted.reduce((sum, s) => sum + countFor(s), 0);
  const withItems = sorted.filter((s) => countFor(s) > 0).length;
  const q = query.trim().toLowerCase();
  const shown = sorted.filter((s) => (q ? s.toLowerCase().includes(q) || getSubjectShortName(s).toLowerCase().includes(q) : showEmpty || countFor(s) > 0));

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Segmented
          id={`${noun}-level`}
          value={level}
          onChange={(l) => {
            setLevel(l);
            setQuery("");
          }}
          options={LEVELS.map((l) => ({ label: l, value: l }))}
        />
        <label className="flex h-12 min-w-0 flex-1 items-center gap-2.5 rounded-full border border-[#1c130c]/15 bg-[#f5e9cf] px-4 transition-colors focus-within:border-[#0f5e48]">
          <Search size={16} className="shrink-0 text-[#5e4a35]" aria-hidden="true" />
          <span className="sr-only">Search subjects</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search subjects, e.g. Stats 1"
            className="h-full w-full min-w-0 bg-transparent text-[0.9rem] text-[#1c130c] outline-none placeholder:text-[#5e4a35]/70"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[0.82rem] text-[#5e4a35]">
        <p aria-live="polite">
          {sorted.length} {level.toLowerCase()} subjects · {plural(total, noun)}
        </p>
        {!q && withItems > 0 && withItems < sorted.length && (
          <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 font-medium">
            <input type="checkbox" checked={showEmpty} onChange={(e) => setShowEmpty(e.target.checked)} className="h-4 w-4 accent-[#0f5e48]" />
            Show subjects without {noun}s
          </label>
        )}
      </div>

      {total === 0 && !q ? (
        <div className="flex flex-col items-center rounded-[1.5rem] border border-dashed border-[#1c130c]/20 px-6 py-16 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-[#ebd9b2] text-[#5e4a35]">
            <Icon size={26} aria-hidden="true" />
          </span>
          <h2 className="kz-serif mt-4 text-[1.5rem]">
            No {noun}s added for {level} subjects yet
          </h2>
          <p className="kz-body mt-1.5 max-w-sm text-[#5e4a35]">They&apos;re being collected and will appear here, grouped by subject.</p>
        </div>
      ) : shown.length === 0 ? (
        <div className={`${card} px-6 py-10 text-center`}>
          <p className="font-semibold text-[#1c130c]">
            No {level.toLowerCase()} subject matches &ldquo;{query}&rdquo;
          </p>
          <button
            type="button"
            onClick={() => setQuery("")}
            className="kz-focus mt-3 inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 text-[0.85rem] font-semibold text-[#5e4a35] hover:bg-[#1c130c]/6 hover:text-[#1c130c]"
          >
            <X size={13} aria-hidden="true" /> Clear search
          </button>
        </div>
      ) : (
        <ul className={`${card} divide-y divide-[#1c130c]/10 overflow-hidden`}>
          {shown.map((s) => {
            const count = countFor(s);
            const full = formatSubjectTitle(s);
            const short = getSubjectShortName(s) || full;
            return (
              <li key={s} className="px-5 py-4">
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="min-w-0 truncate text-[0.98rem] font-bold text-[#1c130c]">
                    {short}
                    {short !== full && <span className="ml-2 text-[0.82rem] font-medium text-[#5e4a35]">{full}</span>}
                  </h2>
                  <span className="shrink-0 text-[0.75rem] font-semibold text-[#5e4a35]">{count > 0 ? plural(count, noun) : `No ${noun}s yet`}</span>
                </div>
                {count > 0 && <div className="mt-3">{renderItems(s)}</div>}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

const itemRow = "flex items-center gap-3 rounded-2xl bg-[#f5e9cf] px-3.5 py-3";

/** "today", "3 days ago", "2 weeks ago": how fresh a channel is, from its newest video. */
function ago(iso: string): string {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return "";
  const days = Math.floor((Date.now() - t) / 86400000);
  if (days < 1) return "today";
  if (days < 14) return `${days} day${days === 1 ? "" : "s"} ago`;
  if (days < 60) return `${Math.floor(days / 7)} weeks ago`;
  if (days < 365) return `${Math.floor(days / 30)} months ago`;
  return "over a year ago";
}

/**
 * One course's channel or playlist as a single row, the way a subscriptions
 * list shows it: the channel's logo, the subject, the channel's name, how
 * recently it posted. The whole row opens it on YouTube.
 */
/** YouTube's mark on red, while a channel's logo loads, where it has none, or where it would not load. */
function LogoMark({ loading }: { loading: boolean }) {
  return (
    <span aria-hidden="true" className={`grid h-14 w-14 place-items-center rounded-full bg-[#c8102e] text-white ${loading ? "animate-pulse" : ""}`}>
      <Youtube size={24} />
    </span>
  );
}

function ChannelCard({ channel, preview, loading }: { channel: CourseChannel; preview?: ChannelPreview; loading: boolean }) {
  const short = getSubjectShortName(channel.subject) || formatSubjectTitle(channel.subject);
  const hindi = /hin?i?di/i.test(channel.title);
  const name = preview?.name || channel.title || "YouTube channel";
  const fresh = preview?.videos[0]?.published ? ago(preview.videos[0].published) : "";
  // Posted in the last two months counts as new; older is just "last video".
  const recent = Boolean(preview?.videos[0]?.published) && Date.now() - Date.parse(preview!.videos[0].published) < 60 * 86400000;
  const kind = preview?.kind === "playlist" || /list=/.test(channel.url) ? "Playlist" : "Channel";

  return (
    <li>
      <a
        href={channel.url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${short}: ${name} on YouTube (opens a new tab)`}
        className="kz-focus group flex h-full items-center gap-3.5 rounded-[1.25rem] border border-[#1c130c]/10 bg-[#fffaf0] p-3.5 transition-[border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-[#1c130c]/25 sm:gap-4 sm:p-4"
      >
        <span className="relative shrink-0">
          {preview?.avatar ? (
            <CdnImage
              src={preview.avatar}
              width={112}
              fallback={<LogoMark loading={false} />}
              className="h-14 w-14 rounded-full object-cover ring-2 ring-[#c8102e]/80 ring-offset-2 ring-offset-[#fffaf0]"
            />
          ) : (
            <LogoMark loading={loading} />
          )}
          {/* the small red badge YouTube uses for "this plays" */}
          <span aria-hidden="true" className="absolute -bottom-1 -right-1 grid h-6 w-6 place-items-center rounded-full border-2 border-[#fffaf0] bg-[#c8102e] text-white">
            {kind === "Playlist" ? <ListVideo size={12} /> : <Play size={11} fill="currentColor" />}
          </span>
        </span>

        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="kz-serif truncate text-[1.12rem] leading-tight text-[#1c130c] sm:text-[1.25rem]">{short}</span>
            {hindi && <span className="shrink-0 rounded-full bg-[#f6b51e]/30 px-2 py-0.5 text-[0.7rem] font-semibold text-[#7a470d]">Hindi</span>}
          </span>
          <span className="mt-0.5 block truncate text-[0.88rem] text-[#5e4a35]">{name}</span>
          <span className="mt-1 block text-[0.78rem] text-[#5e4a35]/85">
            {kind}
            {fresh && (
              <>
                {" · "}
                <span className={recent ? "font-semibold text-[#0f5e48]" : ""}>{recent ? `New video ${fresh}` : `Last video ${fresh}`}</span>
              </>
            )}
          </span>
        </span>

        <span className="grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-full bg-[#1c130c]/[0.05] text-[#1c130c] transition-colors group-hover:bg-[#1c130c] group-hover:text-[#f5e9cf]">
          <ArrowUpRight size={15} className="kz-whoosh" aria-hidden="true" />
        </span>
      </a>
    </li>
  );
}

/**
 * Each course's YouTube channel or playlist (kept under Website → YouTube
 * channels), one row each: the channel's logo, the subject, and how recently
 * it posted. Logos and dates come from /api/channel-previews, cached on the
 * server. Pick a level, or search a subject.
 */
export function YouTubeChannelsBrowser() {
  const channels = useCourseChannels();
  const previews = useFeed<Record<string, ChannelPreview>>("/api/channel-previews");
  const [level, setLevel] = useState<Level>("Foundation");
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const shown = channels
    .filter((c) => c.level === level)
    .filter((c) => !q || c.subject.toLowerCase().includes(q) || getSubjectShortName(c.subject).toLowerCase().includes(q) || c.title.toLowerCase().includes(q))
    .sort((a, b) => a.subject.localeCompare(b.subject) || Number(/hindi/i.test(a.title)) - Number(/hindi/i.test(b.title)));

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <LevelPicker
          id="channel-level"
          levels={LEVELS}
          value={level}
          onChange={(l) => {
            setLevel(l);
            setQuery("");
          }}
        />
        <label className="flex h-11 min-w-0 flex-1 items-center gap-2.5 rounded-full border border-[#1c130c]/15 bg-[#fffaf0] px-4 transition-colors focus-within:border-[#1c130c]/40 sm:max-w-[22rem]">
          <Search size={16} className="shrink-0 text-[#5e4a35]" aria-hidden="true" />
          <span className="sr-only">Search subjects</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search subjects, e.g. Stats 1"
            className="h-full w-full min-w-0 bg-transparent text-[0.9rem] text-[#1c130c] outline-none placeholder:text-[#5e4a35]/70"
          />
        </label>
      </div>

      {shown.length === 0 ? (
        <div className="rounded-[1.25rem] border border-dashed border-[#1c130c]/20 px-6 py-14 text-center">
          <h2 className="kz-serif text-[1.5rem]">{q ? `No ${level.toLowerCase()} subject matches “${query}”` : `No ${level.toLowerCase()} channels yet`}</h2>
          <p className="kz-body mt-1.5 text-[#5e4a35]">{q ? "Try a shorter name, like Maths 1." : "They’re being collected and will appear here."}</p>
        </div>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
          {shown.map((c) => (
            <ChannelCard key={c.url} channel={c} preview={previews?.[c.url]} loading={previews === undefined} />
          ))}
        </ul>
      )}
    </div>
  );
}

export function BooksBrowser() {
  return (
    <SubjectBrowser
      noun="book"
      icon={Library}
      countFor={(s) => RECOMMENDED_BOOKS[s]?.length ?? 0}
      renderItems={(s) => (
        <ul className="space-y-1.5">
          {(RECOMMENDED_BOOKS[s] ?? []).map((b) => {
            const Icon = b.kind === "pdf" ? FileText : BookOpenText;
            return (
              <li key={b.title} className={itemRow}>
                <Icon size={20} className="shrink-0 text-[#0f5e48]" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[0.9rem] font-semibold text-[#1c130c]">{b.title}</p>
                  {b.author && <p className="truncate text-[0.75rem] text-[#5e4a35]">{b.author}</p>}
                </div>
                <ToolLink url={b.url} label={b.kind === "pdf" ? "Open PDF" : "View"} accessibleName={`Open ${b.title}`} />
              </li>
            );
          })}
        </ul>
      )}
    />
  );
}

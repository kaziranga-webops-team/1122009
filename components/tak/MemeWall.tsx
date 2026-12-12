"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Heart, ImageOff, RefreshCw, X } from "lucide-react";
import { fetchGallery, getCachedGallery, toDirectImageUrl, type GalleryRow } from "@/lib/content/api";
import { useAllLikes, useLikes } from "@/lib/tak/useLikes";
import { generateImageId } from "@/lib/core/firebase";
import { Segmented } from "@/components/kz/PageHero";
import { GALLERY_FORM_URL, WALL_KINDS, isApprovedRow, kindLabel, kindOf, type WallKind } from "@/components/tak/memes";

/* ═══════════════════════════════════════════════════════════════════
   The meme wall: the second segment of the Tak news show, and the home of
   everything members send in (the gallery page is gone). Memes, photos,
   creativity, stickers and chat screenshots from the gallery sheet, pinned
   to a corkboard as polaroids and newspaper clippings. Above the board, the
   front page of the Kaziranga Tak Times carries the week's most-hearted meme.
   ═══════════════════════════════════════════════════════════════════ */

type Filter = "all" | WallKind;
type Sort = "hot" | "new";

interface Meme {
  row: GalleryRow;
  id: string;
  likes: number;
  time: number;
  kind: WallKind;
}

/** How many go up on the board at once; "Pin up more" adds the next lot. */
const PAGE = 12;
const WEEK = 7 * 24 * 60 * 60 * 1000;

/** Hand-pinned, so never quite straight. Fixed per position, not random, so it does not jitter on re-render. */
const TILTS = [-2.4, 1.8, -1.1, 2.6, -1.9, 1.2, -0.6, 2.1];
const PINS = ["#c8102e", "#f6b51e", "#2343b8", "#0f5e48", "#e2387a"];

const parseTime = (t: string) => {
  const n = Date.parse(t || "");
  return Number.isFinite(n) ? n : 0;
};

function showDate(time: number): string {
  if (!time) return "";
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(new Date(time));
}

const wallRows = (rows: GalleryRow[] | null) => (rows || []).filter((r) => isApprovedRow(r) && r.Image_url?.trim());

export default function MemeWall() {
  const [rows, setRows] = useState<GalleryRow[]>(() => wallRows(getCachedGallery()));
  const [status, setStatus] = useState<"loading" | "ready" | "error">(() => (getCachedGallery() ? "ready" : "loading"));
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("hot");
  const [shown, setShown] = useState(PAGE);
  const [open, setOpen] = useState<{ list: Meme[]; index: number } | null>(null);
  const likes = useAllLikes();

  const load = useCallback(() => {
    setStatus((s) => (s === "ready" ? s : "loading"));
    setError("");
    fetchGallery()
      .then((data) => {
        setRows(wallRows(data));
        setStatus("ready");
      })
      .catch((err: Error) => {
        setError(err?.message || "The wall could not be loaded.");
        setStatus((s) => (s === "ready" ? s : "error"));
      });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const items: Meme[] = useMemo(
    () =>
      rows.map((row) => {
        const id = generateImageId(row.Student, row.Timestamp);
        return { row, id, likes: likes[id] || 0, time: parseTime(row.Timestamp), kind: kindOf(row) };
      }),
    [rows, likes],
  );

  // The front page is for memes only: the most-hearted meme of the last
  // seven days, else the most-hearted ever, else simply the newest.
  const headline = useMemo(() => {
    const memes = items.filter((m) => m.kind === "meme");
    if (!memes.length) return null;
    const now = Date.now();
    const best = (list: Meme[]) => list.reduce((a, b) => (b.likes > a.likes || (b.likes === a.likes && b.time > a.time) ? b : a));
    const week = memes.filter((m) => m.likes > 0 && m.time && now - m.time <= WEEK);
    if (week.length) return { meme: best(week), kicker: "Meme of the week" };
    const loved = memes.filter((m) => m.likes > 0);
    if (loved.length) return { meme: best(loved), kicker: "Most loved meme" };
    return { meme: memes.reduce((a, b) => (b.time > a.time ? b : a)), kicker: "Fresh off the press" };
  }, [items]);

  // Only chips that have something under them.
  const chips = useMemo(() => {
    const count = (k: WallKind) => items.filter((m) => m.kind === k).length;
    return [
      { value: "all" as Filter, label: "All", count: items.length },
      ...WALL_KINDS.map((w) => ({ value: w.kind as Filter, label: w.label, count: count(w.kind) })).filter((c) => c.count > 0),
    ];
  }, [items]);

  const list = useMemo(() => {
    const filtered = filter === "all" ? items : items.filter((m) => m.kind === filter);
    return [...filtered].sort((a, b) => (sort === "hot" ? b.likes - a.likes || b.time - a.time : b.time - a.time));
  }, [items, filter, sort]);

  // A new filter starts the board from the top again.
  useEffect(() => setShown(PAGE), [filter, sort]);

  const visible = list.slice(0, shown);
  const openMeme = (from: Meme[], m: Meme) => setOpen({ list: from, index: Math.max(0, from.indexOf(m)) });

  return (
    <MotionConfig reducedMotion="user">
      <section id="memes" aria-labelledby="meme-wall-title" className="relative scroll-mt-24 overflow-x-clip border-t-2 border-[#f5e9cf]/10 bg-[#1c130c]">
        <div className="mx-auto max-w-[90rem] px-5 pb-24 pt-16 sm:px-8 md:px-12 md:pb-32 md:pt-20">
          {/* ─── The segment's title card ─── */}
          <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-2 rounded-full bg-[#c8102e] px-3 py-1 text-[0.8rem] font-bold uppercase tracking-wide text-white">
                  <span aria-hidden="true" className="h-2 w-2 animate-pulse rounded-full bg-white motion-reduce:animate-none" />
                  On air
                </span>
                <span className="kz-label text-[#f5e9cf]/60">Segment 02 · The pin-up board</span>
              </p>
              <h2 id="meme-wall-title" className="kz-display kz-offset mt-4 text-[clamp(2.6rem,6vw,4.6rem)] text-[#f6b51e]" style={{ ["--offset" as string]: "#e2387a" }}>
                The meme wall
              </h2>
              <p className="kz-lead mt-4 text-[#f5e9cf]/80">
                Everything the house sends in, pinned up in one place: the memes the group chat laughed at, photos from meetups, art, stickers and the screenshots nobody will let go. Tap one to see it big, and heart the ones you like.
              </p>
            </div>
            <div className="flex flex-col items-start gap-2 md:items-end">
              <a href={GALLERY_FORM_URL} target="_blank" rel="noopener noreferrer" className="kz-btn kz-focus bg-[#f6b51e] text-[#1c130c]">
                Pin something up <ArrowRight size={16} />
              </a>
              <p className="max-w-[18rem] text-[0.82rem] text-[#f5e9cf]/60 md:text-right">Memes, photos, art or stickers. A moderator pins them up.</p>
            </div>
          </div>

          {status === "loading" && <WallSkeleton />}

          {status === "error" && (
            <Notice title="Signal lost" body={`The meme wall did not come through. ${error}`}>
              <button type="button" onClick={load} className="kz-btn kz-btn--sm kz-focus bg-[#1c130c] text-[#f6b51e]">
                <RefreshCw size={15} /> Try again
              </button>
            </Notice>
          )}

          {status === "ready" && items.length === 0 && (
            <Notice title="Nothing on the wall yet" body="Nothing has been pinned up so far. Send in the meme everyone in the group chat is still quoting, or a photo from your last meetup.">
              <a href={GALLERY_FORM_URL} target="_blank" rel="noopener noreferrer" className="kz-btn kz-btn--sm kz-focus bg-[#c8102e] text-white">
                Be the first <ArrowRight size={15} />
              </a>
            </Notice>
          )}

          {status === "ready" && items.length > 0 && (
            <>
              {headline && (
                <FrontPage
                  meme={headline.meme}
                  kicker={headline.kicker}
                  total={items.length}
                  onOpen={() => openMeme([headline.meme, ...list.filter((m) => m !== headline.meme)], headline.meme)}
                />
              )}

              <div className="mt-12 flex flex-wrap items-center justify-between gap-4">
                <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
                  {chips.map((c) => {
                    const on = filter === c.value;
                    return (
                      <button
                        key={c.value}
                        type="button"
                        aria-pressed={on}
                        onClick={() => setFilter(c.value)}
                        className={`kz-focus inline-flex h-10 items-center gap-2 rounded-full border px-4 text-[0.92rem] font-semibold transition-colors ${
                          on ? "border-[#f6b51e] bg-[#f6b51e] text-[#1c130c]" : "border-[#f5e9cf]/25 text-[#f5e9cf]/85 hover:border-[#f5e9cf]/60 hover:text-[#f5e9cf]"
                        }`}
                      >
                        {c.label}
                        <span className={`tabular-nums text-[0.82rem] ${on ? "text-[#1c130c]/70" : "text-[#f5e9cf]/50"}`}>{c.count}</span>
                      </button>
                    );
                  })}
                </div>
                <Segmented
                  id="meme-sort"
                  dark
                  value={sort}
                  onChange={setSort}
                  options={[
                    { label: "Most loved", value: "hot" },
                    { label: "Newest", value: "new" },
                  ]}
                />
              </div>

              {/* The corkboard, in its wooden frame */}
              <div
                className="mt-6 rounded-[1.1rem] border-[10px] border-[#5a3418] bg-[#b07b45] p-4 shadow-[inset_0_0_40px_rgba(40,20,5,0.55)] sm:p-6"
                style={{
                  backgroundImage: "radial-gradient(rgba(70,35,10,0.35) 1px, transparent 1.6px), radial-gradient(rgba(255,230,190,0.2) 1px, transparent 1.6px)",
                  backgroundSize: "7px 7px, 11px 11px",
                  backgroundPosition: "0 0, 3px 5px",
                }}
              >
                {visible.length ? (
                  <ul className="columns-1 gap-5 min-[420px]:columns-2 sm:gap-6 lg:columns-3 xl:columns-4">
                    {visible.map((m, i) => (
                      <li key={m.id} className="mb-6 break-inside-avoid pt-3 sm:mb-7">
                        <Pinned meme={m} index={i} onOpen={() => openMeme(list, m)} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="py-12 text-center font-semibold text-[#1c130c]">Nothing pinned up here yet.</p>
                )}
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 text-[0.9rem] text-[#f5e9cf]/65">
                <span aria-live="polite">
                  Showing {visible.length} of {list.length}
                </span>
                {shown < list.length && (
                  <button type="button" onClick={() => setShown((n) => n + PAGE)} className="kz-btn kz-btn--sm kz-btn--outline kz-focus text-[#f5e9cf]">
                    Pin up more
                  </button>
                )}
              </div>
            </>
          )}
        </div>

        <AnimatePresence>
          {open && <Lightbox key="lightbox" list={open.list} index={open.index} onIndex={(index) => setOpen((o) => (o ? { ...o, index } : o))} onClose={() => setOpen(null)} />}
        </AnimatePresence>
      </section>
    </MotionConfig>
  );
}

/* ═══ Pieces ════════════════════════════════════════════════════════ */

function MemeImage({ meme, width = 900, className = "", eager = false }: { meme: Meme; width?: number; className?: string; eager?: boolean }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span className="flex aspect-square w-full flex-col items-center justify-center gap-2 bg-[#ebd9b2] text-[#5e4a35]">
        <ImageOff size={30} aria-hidden="true" />
        <span className="kz-label">Picture missing</span>
      </span>
    );
  }
  return (
    // A plain img: these come from Drive and other hosts through the CDN helper.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={toDirectImageUrl(meme.row.Image_url, width)}
      alt={`${kindLabel(meme.kind)} shared by ${meme.row.Student || "a member"}`}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      onError={() => setFailed(true)}
      className={`block h-auto w-full bg-[#ebd9b2] ${className}`}
    />
  );
}

/** A heart, live from the likes database. */
function LikeButton({ id, dark = false }: { id: string; dark?: boolean }) {
  const { likeCount, hasLiked, toggleLike } = useLikes(id);
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.85 }}
      onClick={(e) => {
        e.stopPropagation();
        void toggleLike();
      }}
      aria-pressed={hasLiked}
      aria-label={`${hasLiked ? "Unlike" : "Like"} (${likeCount} ${likeCount === 1 ? "heart" : "hearts"})`}
      className={`kz-focus inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border-2 px-3 text-[0.85rem] font-bold tabular-nums transition-colors ${
        hasLiked
          ? "border-[#c8102e] bg-[#c8102e] text-white"
          : dark
            ? "border-[#f5e9cf]/40 text-[#f5e9cf] hover:border-[#f5e9cf]"
            : "border-[#1c130c] text-[#1c130c] hover:bg-[#f6b51e]"
      }`}
    >
      <Heart size={14} aria-hidden="true" className={hasLiked ? "fill-white" : ""} strokeWidth={hasLiked ? 0 : 2.2} />
      {likeCount}
    </motion.button>
  );
}

/**
 * One meme on the board. Most go up as polaroids on a coloured pin; every
 * third is a clipping cut from the paper, taped on, with a torn bottom edge.
 */
function Pinned({ meme, index, onOpen }: { meme: Meme; index: number; onOpen: () => void }) {
  const tilt = TILTS[index % TILTS.length];
  const clipping = index % 3 === 1;
  const name = meme.row.Student?.trim() || "A member";
  const date = showDate(meme.time);

  const picture = (
    <button type="button" onClick={onOpen} aria-label={`Open the ${kindLabel(meme.kind).toLowerCase()} from ${name}`} className="kz-focus relative block w-full cursor-zoom-in">
      <MemeImage meme={meme} />
      {meme.kind !== "meme" && meme.kind !== "other" && <span className="kz-label absolute left-2 top-2 bg-[#1c130c]/80 px-2 py-1 text-[0.62rem] text-[#f5e9cf]">{kindLabel(meme.kind)}</span>}
    </button>
  );

  if (clipping) {
    return (
      <figure
        className="group relative bg-[#f1e8d4] px-3 pb-6 pt-3 text-[#1c130c] shadow-[0_14px_24px_-12px_rgba(0,0,0,0.65)] transition-transform duration-300 hover:-translate-y-1 hover:rotate-0 motion-reduce:transition-none"
        style={{ rotate: `${tilt}deg`, clipPath: "polygon(0 0,100% 0,100% calc(100% - 8px),94% 100%,86% calc(100% - 6px),76% 100%,66% calc(100% - 7px),55% 100%,45% calc(100% - 6px),34% 100%,24% calc(100% - 7px),14% 100%,6% calc(100% - 5px),0 100%)" }}
      >
        <span aria-hidden="true" className="absolute -top-0.5 left-1/2 h-5 w-20 -translate-x-1/2 -rotate-3 bg-[#f6e7b8]/85 shadow-sm" />
        <p className="kz-label flex items-center justify-between border-b-2 border-double border-[#1c130c]/60 pb-1.5 pt-2 text-[0.62rem]">
          <span>Kaziranga Tak</span>
          <span className="text-[#c8102e]">{meme.likes >= 5 ? "Viral" : "Breaking"}</span>
        </p>
        <div className="mt-2.5 grayscale-[15%] sepia-[10%]">{picture}</div>
        <figcaption className="mt-2.5 flex items-end justify-between gap-2">
          <span className="min-w-0">
            <span className="kz-serif block truncate text-[1.05rem] leading-tight">Sent in by {name}</span>
            {date && <span className="text-[0.78rem] text-[#5e4a35]">{date}</span>}
          </span>
          <LikeButton id={meme.id} />
        </figcaption>
      </figure>
    );
  }

  return (
    <figure
      className="group relative bg-[#fffaf0] p-2.5 pb-3 text-[#1c130c] shadow-[0_14px_24px_-12px_rgba(0,0,0,0.65)] transition-transform duration-300 hover:-translate-y-1 hover:rotate-0 motion-reduce:transition-none"
      style={{ rotate: `${tilt}deg` }}
    >
      <span
        aria-hidden="true"
        className="absolute -top-2.5 left-1/2 z-10 h-5 w-5 -translate-x-1/2 rounded-full shadow-[0_3px_4px_rgba(0,0,0,0.45)]"
        style={{ background: `radial-gradient(circle at 35% 30%, rgba(255,255,255,0.7) 0 2px, ${PINS[index % PINS.length]} 3px)` }}
      />
      {picture}
      <figcaption className="mt-2.5 flex items-center justify-between gap-2 px-0.5">
        <span className="min-w-0">
          <span className="block truncate font-[family-name:var(--kz-f-display)] text-[1.05rem] leading-tight">{name}</span>
          {date && <span className="text-[0.78rem] text-[#5e4a35]">{date}</span>}
        </span>
        <LikeButton id={meme.id} />
      </figcaption>
    </figure>
  );
}

/**
 * The front page of the Kaziranga Tak Times, full width above the board:
 * the masthead across the top, the headline meme large on one side, and the
 * kicker, headline and caption on the other. Stacks on a phone.
 */
function FrontPage({ meme, kicker, total, onOpen }: { meme: Meme; kicker: string; total: number; onOpen: () => void }) {
  const name = meme.row.Student?.trim() || "A member";
  const date = showDate(meme.time);
  const stamp = meme.likes >= 5 ? "Viral" : "Breaking";
  return (
    <article aria-label={`${kicker}: the Kaziranga Tak Times`} className="mt-12 rounded-md bg-[#f3ead6] p-4 text-[#1c130c] sm:p-6 md:p-8">
      <header className="border-b-[3px] border-double border-[#1c130c] pb-3 text-center">
        <p className="kz-display text-[clamp(1.8rem,5vw,3.2rem)] leading-none">The Kaziranga Tak Times</p>
        <p className="kz-label mt-3 flex flex-wrap justify-between gap-x-4 gap-y-1 border-t border-[#1c130c]/40 pt-2 text-[0.62rem]">
          <span>{date || "This week"}</span>
          <span>{total} on the wall</span>
          <span>Price: one heart</span>
        </p>
      </header>

      <div className="mt-6 grid items-center gap-6 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:gap-10">
        <button type="button" onClick={onOpen} aria-label={`Open the headline meme from ${name}`} className="kz-focus block w-full cursor-zoom-in border-2 border-[#1c130c] bg-[#ebd9b2]">
          <MemeImage meme={meme} width={1200} eager className="max-h-[32rem] object-contain" />
        </button>

        <div>
          <p className="flex flex-wrap items-center gap-2">
            <span className="kz-label rounded-sm bg-[#c8102e] px-2 py-1 text-[0.66rem] text-white">{stamp}</span>
            <span className="kz-label text-[0.72rem] text-[#c8102e]">{kicker}</span>
          </p>
          <h3 className="kz-serif mt-3 text-[clamp(1.6rem,3vw,2.4rem)] leading-tight">
            {meme.likes > 0 ? `${name} has the house in splits` : `New on the wall, from ${name}`}
          </h3>
          <p className="mt-3 max-w-md text-[0.98rem] leading-relaxed text-[#5e4a35]">
            {meme.likes > 0 ? `${meme.likes} ${meme.likes === 1 ? "heart" : "hearts"} so far. ` : "No hearts yet. "}
            {date ? `Pinned up on ${date}, sent in by ${name}. ` : `Sent in by ${name}. `}Tap it to see it big.
          </p>
          <div className="mt-5 flex items-center gap-3 border-t border-[#1c130c]/25 pt-4">
            <LikeButton id={meme.id} />
            <span className="text-[0.85rem] text-[#5e4a35]">Most hearts wins the front page.</span>
          </div>
        </div>
      </div>
    </article>
  );
}

function Notice({ title, body, children }: { title: string; body: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto mt-12 max-w-lg -rotate-1 bg-[#f3ead6] p-6 text-center text-[#1c130c] shadow-[0_30px_50px_-25px_rgba(0,0,0,0.95)] sm:p-8">
      <p className="kz-label border-b-[3px] border-double border-[#1c130c] pb-2 text-[0.7rem]">The Kaziranga Tak Times</p>
      <h3 className="kz-display mt-4 text-[2rem]">{title}</h3>
      <p className="mt-3 text-[0.95rem] text-[#5e4a35]">{body}</p>
      <div className="mt-6 flex justify-center">{children}</div>
    </div>
  );
}

function WallSkeleton() {
  const aspects = ["aspect-square", "aspect-[4/5]", "aspect-[3/4]", "aspect-[4/3]", "aspect-square", "aspect-[3/5]"];
  return (
    <div className="mt-12 space-y-12" aria-busy="true" aria-label="Loading the meme wall">
      <div className="h-[22rem] w-full animate-pulse rounded-md bg-[#f5e9cf]/10" />
      <div className="rounded-[1.1rem] border-[10px] border-[#5a3418] bg-[#b07b45]/70 p-5">
        <div className="columns-1 gap-5 min-[420px]:columns-2 lg:columns-3 xl:columns-4">
          {aspects.map((a, i) => (
            <div key={i} className="mb-6 break-inside-avoid bg-[#fffaf0]/80 p-2.5" style={{ rotate: `${TILTS[i]}deg` }}>
              <div className={`${a} w-full animate-pulse bg-[#ebd9b2]`} />
              <div className="mt-2.5 h-4 w-2/3 animate-pulse bg-[#ebd9b2]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ═══ Lightbox ══════════════════════════════════════════════════════ */

function Lightbox({ list, index, onIndex, onClose }: { list: Meme[]; index: number; onIndex: (i: number) => void; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const meme = list[index];
  const many = list.length > 1;
  const go = useCallback((step: number) => onIndex((index + step + list.length) % list.length), [index, list.length, onIndex]);

  // Focus moves in, the page behind stops scrolling, and focus goes back to
  // the picture that opened it on close.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const html = document.documentElement;
    const overflow = html.style.overflow;
    html.style.overflow = "hidden";
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      html.style.overflow = overflow;
      before?.focus?.({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight" && many) go(1);
      else if (e.key === "ArrowLeft" && many) go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, many, onClose]);

  if (!meme) return null;
  const name = meme.row.Student?.trim() || "A member";
  const date = showDate(meme.time);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      role="dialog"
      aria-modal="true"
      aria-label={`${kindLabel(meme.kind)} from ${name}`}
      className="kz-font fixed inset-0 z-[10000] flex flex-col bg-[#0d0905]/90 p-3 text-[#f5e9cf] backdrop-blur-sm sm:p-6"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="kz-label text-[#f5e9cf]/70" aria-live="polite">
          {many ? `${index + 1} of ${list.length}` : "On the wall"}
        </span>
        <button ref={closeRef} type="button" onClick={onClose} aria-label="Close" className="kz-focus grid h-11 w-11 place-items-center rounded-full bg-[#f5e9cf]/10 hover:bg-[#f5e9cf]/20">
          <X size={20} />
        </button>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center py-3" onClick={(e) => e.target === e.currentTarget && onClose()}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={meme.id}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            drag={many ? "x" : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.5}
            onDragEnd={(_, info) => {
              if (info.offset.x < -70) go(1);
              else if (info.offset.x > 70) go(-1);
            }}
            className="flex h-full max-h-full w-full max-w-4xl touch-pan-y items-center justify-center"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={toDirectImageUrl(meme.row.Image_url, 1600)}
              alt={`${kindLabel(meme.kind)} shared by ${name}`}
              draggable={false}
              className="max-h-full max-w-full select-none border-[6px] border-[#fffaf0] bg-[#ebd9b2] object-contain shadow-[0_30px_60px_-20px_rgba(0,0,0,0.9)]"
            />
          </motion.div>
        </AnimatePresence>

        {many && (
          <>
            <button type="button" onClick={() => go(-1)} aria-label="Previous picture" className="kz-focus absolute left-0 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-[#f6b51e] text-[#1c130c] shadow-lg sm:left-2">
              <ArrowLeft size={20} />
            </button>
            <button type="button" onClick={() => go(1)} aria-label="Next picture" className="kz-focus absolute right-0 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-[#f6b51e] text-[#1c130c] shadow-lg sm:right-2">
              <ArrowRight size={20} />
            </button>
          </>
        )}
      </div>

      <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-[family-name:var(--kz-f-display)] text-[1.25rem] leading-tight">{name}</p>
          <p className="text-[0.85rem] text-[#f5e9cf]/65">
            {kindLabel(meme.kind)}
            {date ? ` · ${date}` : ""}
          </p>
        </div>
        <LikeButton id={meme.id} dark />
      </div>
    </motion.div>
  );
}

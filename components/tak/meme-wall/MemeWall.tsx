"use client";

import { AnimatePresence, MotionConfig } from "framer-motion";
import { ArrowRight, RefreshCw } from "lucide-react";
import { Segmented } from "@/components/kz/PageHero";
import { GALLERY_FORM_URL } from "@/components/tak/memes";
import { PAGE } from "@/components/tak/meme-wall/constants";
import FrontPage from "@/components/tak/meme-wall/FrontPage";
import Lightbox from "@/components/tak/meme-wall/Lightbox";
import Notice from "@/components/tak/meme-wall/Notice";
import Pinned from "@/components/tak/meme-wall/Pinned";
import { useMemeWall } from "@/components/tak/meme-wall/useMemeWall";
import WallSkeleton from "@/components/tak/meme-wall/WallSkeleton";

/* ═══════════════════════════════════════════════════════════════════
   The meme wall: the second segment of the Tak news show, and the home of
   everything members send in (the gallery page is gone). Memes, photos,
   creativity, stickers and chat screenshots from the gallery sheet, pinned
   to a corkboard as polaroids and newspaper clippings. Above the board, the
   front page of the Kaziranga Tak Times carries the week's most-hearted meme.
   ═══════════════════════════════════════════════════════════════════ */

export default function MemeWall() {
  const { status, error, load, filter, setFilter, sort, setSort, shown, setShown, open, setOpen, items, headline, chips, list, visible, openMeme } = useMemeWall();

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

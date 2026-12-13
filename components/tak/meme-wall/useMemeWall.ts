"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { fetchGallery, getCachedGallery, type GalleryRow } from "@/lib/content/api";
import { useAllLikes } from "@/lib/tak/useLikes";
import { generateImageId } from "@/lib/core/firebase";
import { WALL_KINDS, kindOf, type WallKind } from "@/components/tak/memes";
import { PAGE, WEEK } from "@/components/tak/meme-wall/constants";
import type { Filter, Meme, Sort } from "@/components/tak/meme-wall/types";
import { parseTime, wallRows } from "@/components/tak/meme-wall/utils";

/** The wall's data: the gallery rows, their hearts, the front page, the chips and the board's list. */
export function useMemeWall() {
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

  return { status, error, load, filter, setFilter, sort, setSort, shown, setShown, open, setOpen, items, headline, chips, list, visible, openMeme };
}

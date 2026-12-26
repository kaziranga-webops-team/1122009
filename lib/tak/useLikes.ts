"use client";

// Likes on Kaziranga Tak memes. Anyone may like (no sign-in on the public
// site); the count lives in Supabase's tak_likes table and changes only
// through like_meme(), which moves it by one. Whether *you* liked a meme is
// remembered in this browser.

import { useEffect, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "@/lib/supabase/env";

const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY);
/** Fetched when the first heart is on the page, after the page itself. */
const client = () => import("@/lib/supabase/browser").then((m) => m.supabase());

/** A stable id for a meme from who posted it and when. */
export function generateImageId(student: string, timestamp: string): string {
  const raw = `${student}_${timestamp}`;
  return raw.replace(/[.#$\[\]\/\\:,]/g, "_").replace(/\s+/g, "_");
}

const likedKey = (imageId: string) => `liked_${imageId}`;

function rememberLiked(imageId: string, liked: boolean) {
  try {
    if (liked) localStorage.setItem(likedKey(imageId), "true");
    else localStorage.removeItem(likedKey(imageId));
  } catch {
    // private windows may refuse storage
  }
}

/*
 * One live channel for every like counter on the page. A channel per meme
 * crashed the page: Supabase hands back a channel that already exists by
 * name, and adding to one that is already subscribed throws (it happens as
 * soon as a meme shows twice, or React mounts a counter twice). So every
 * counter listens here instead; the channel opens with the first counter,
 * under a name of its own, and closes with the last.
 */
type Listener = (imageId: string, count: number) => void;
const listeners = new Set<Listener>();
let channel: RealtimeChannel | null = null;
let opened = 0;

/** Every count, asked for once and shared by all the hearts (it was one request each). */
let counts: Promise<Record<string, number>> | null = null;

function loadCounts(): Promise<Record<string, number>> {
  counts ??= client()
    .then((db) => db.from("tak_likes").select("image_id, count"))
    .then(({ data, error }) => {
      if (error) throw error;
      return Object.fromEntries(data.map((r) => [r.image_id as string, r.count as number]));
    })
    .catch(() => {
      counts = null; // asked again by the next heart
      return {};
    });
  return counts;
}

/** Tells every heart a count that changed, and keeps it for those drawn later. */
function changed(imageId: string, count: number) {
  void counts?.then((all) => (all[imageId] = count));
  listeners.forEach((l) => l(imageId, count));
}

async function openChannel() {
  const db = await client();
  // Everyone may have left, or another heart got here first, while it loaded.
  if (channel || !listeners.size) return;
  channel = db
    .channel(`tak_likes:${++opened}:${Date.now()}`)
    .on("postgres_changes", { event: "*", schema: "public", table: "tak_likes" }, (payload) => {
      const row = payload.new as { image_id?: string; count?: number } | null;
      if (row?.image_id && typeof row.count === "number") changed(row.image_id, row.count);
    })
    .subscribe();
}

function listen(fn: Listener): () => void {
  listeners.add(fn);
  if (!channel) void openChannel().catch(() => {}); // counts still show, only not live
  return () => {
    listeners.delete(fn);
    if (listeners.size) return;
    counts = null; // no longer kept live, so read afresh next time
    const closing = channel;
    channel = null;
    if (closing) void client().then((db) => db.removeChannel(closing));
  };
}

export function useLikes(imageId: string) {
  const [likeCount, setLikeCount] = useState<number>(0);
  const [hasLiked, setHasLiked] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem(likedKey(imageId)) === "true";
  });

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let alive = true;
    void loadCounts().then((all) => alive && setLikeCount(all[imageId] ?? 0));
    const stop = listen((id, count) => id === imageId && setLikeCount(count));
    return () => {
      alive = false;
      stop();
    };
  }, [imageId]);

  const toggleLike = async () => {
    const next = !hasLiked;
    setHasLiked(next);
    rememberLiked(imageId, next);
    setLikeCount((c) => Math.max(c + (next ? 1 : -1), 0));
    if (!isSupabaseConfigured) return;

    const { data, error } = await client()
      .then((db) => db.rpc("like_meme", { p_image_id: imageId, p_delta: next ? 1 : -1 }))
      .catch((e: Error) => ({ data: null, error: e }));
    if (error) {
      console.error("Like failed:", error.message);
      setHasLiked(!next);
      rememberLiked(imageId, !next);
      setLikeCount((c) => Math.max(c + (next ? -1 : 1), 0));
      return;
    }
    if (typeof data === "number") changed(imageId, data);
  };

  return { likeCount, hasLiked, toggleLike };
}

/** Every meme's like count, kept live. */
export function useAllLikes() {
  const [likesMap, setLikesMap] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let alive = true;
    void loadCounts().then((all) => alive && setLikesMap({ ...all }));
    const stop = listen((id, count) => setLikesMap((m) => (m[id] === count ? m : { ...m, [id]: count })));
    return () => {
      alive = false;
      stop();
    };
  }, []);

  return likesMap;
}

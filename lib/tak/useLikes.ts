"use client";

// Likes on Kaziranga Tak memes. Anyone may like (no sign-in on the public
// site); the count lives in Supabase's tak_likes table and changes only
// through like_meme(), which moves it by one. Whether *you* liked a meme is
// remembered in this browser.

import { useEffect, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabase } from "@/lib/supabase/browser";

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

function listen(fn: Listener): () => void {
  listeners.add(fn);
  if (!channel) {
    channel = supabase()
      .channel(`tak_likes:${++opened}:${Date.now()}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "tak_likes" }, (payload) => {
        const row = payload.new as { image_id?: string; count?: number } | null;
        if (row?.image_id && typeof row.count === "number") listeners.forEach((l) => l(row.image_id!, row.count!));
      })
      .subscribe();
  }
  return () => {
    listeners.delete(fn);
    if (!listeners.size && channel) {
      void supabase().removeChannel(channel);
      channel = null;
    }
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
    void supabase()
      .from("tak_likes")
      .select("count")
      .eq("image_id", imageId)
      .maybeSingle()
      .then(({ data }) => alive && setLikeCount(data?.count ?? 0));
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

    const { data, error } = await supabase().rpc("like_meme", { p_image_id: imageId, p_delta: next ? 1 : -1 });
    if (error) {
      console.error("Like failed:", error.message);
      setHasLiked(!next);
      rememberLiked(imageId, !next);
      setLikeCount((c) => Math.max(c + (next ? -1 : 1), 0));
      return;
    }
    if (typeof data === "number") setLikeCount(data);
  };

  return { likeCount, hasLiked, toggleLike };
}

/** Every meme's like count, kept live. */
export function useAllLikes() {
  const [likesMap, setLikesMap] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let alive = true;
    const load = () =>
      supabase()
        .from("tak_likes")
        .select("image_id, count")
        .then(({ data }) => {
          if (!alive || !data) return;
          setLikesMap(Object.fromEntries(data.map((r) => [r.image_id as string, r.count as number])));
        });
    void load();
    const stop = listen((id, count) => setLikesMap((m) => (m[id] === count ? m : { ...m, [id]: count })));
    return () => {
      alive = false;
      stop();
    };
  }, []);

  return likesMap;
}

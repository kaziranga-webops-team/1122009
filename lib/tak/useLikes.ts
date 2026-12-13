"use client";

// Likes on Kaziranga Tak memes. Anyone may like (no sign-in on the public
// site); the count lives in Supabase's tak_likes table and changes only
// through like_meme(), which moves it by one. Whether *you* liked a meme is
// remembered in this browser.

import { useEffect, useState } from "react";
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
    const channel = supabase()
      .channel(`tak_likes:${imageId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "tak_likes", filter: `image_id=eq.${imageId}` }, (payload) => {
        const next = (payload.new as { count?: number } | null)?.count;
        if (typeof next === "number") setLikeCount(next);
      })
      .subscribe();
    return () => {
      alive = false;
      void supabase().removeChannel(channel);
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
    const channel = supabase()
      .channel("tak_likes:all")
      .on("postgres_changes", { event: "*", schema: "public", table: "tak_likes" }, () => void load())
      .subscribe();
    return () => {
      alive = false;
      void supabase().removeChannel(channel);
    };
  }, []);

  return likesMap;
}

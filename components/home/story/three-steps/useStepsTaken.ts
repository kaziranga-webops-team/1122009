"use client";

import { useCallback, useEffect, useState } from "react";
import { TAKEN_KEY } from "@/components/home/story/three-steps/constants";

/** Step index → when it was taken (ISO date). */
export type Taken = Record<number, string>;

/**
 * Which of the three steps this browser has taken. Kept in localStorage, so
 * a visitor who comes back sees their stamps already postmarked. `fresh` is
 * the step taken just now, the only postmark that lands with a thump.
 */
export function useStepsTaken() {
  const [taken, setTaken] = useState<Taken>({});
  const [fresh, setFresh] = useState<number | null>(null);

  // Read after mount: the server has no localStorage, and the first frame must match it.
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(TAKEN_KEY) || "{}");
      if (saved && typeof saved === "object") setTaken(saved as Taken);
    } catch {
      /* nothing saved, or storage is off */
    }
  }, []);

  const take = useCallback((i: number) => {
    setTaken((t) => {
      if (t[i]) return t;
      const next = { ...t, [i]: new Date().toISOString() };
      try {
        localStorage.setItem(TAKEN_KEY, JSON.stringify(next));
      } catch {
        /* storage is off: the postmark still shows for this visit */
      }
      return next;
    });
    setFresh(i);
  }, []);

  return { taken, fresh, take };
}

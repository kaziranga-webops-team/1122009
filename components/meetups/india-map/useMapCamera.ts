"use client";

import { useEffect, useRef, useState } from "react";
import { animate } from "framer-motion";
import { EASE, HOME } from "@/components/meetups/india-map/constants";
import type { View } from "@/components/meetups/india-map/types";

/** The camera, flown to `target` whenever it changes; `moving` while in flight. */
export function useMapCamera(target: View, reduce: boolean | null) {
  const [view, setView] = useState<View>(HOME);
  const [moving, setMoving] = useState(false);
  const viewRef = useRef(view);
  viewRef.current = view;

  // ─── Camera ────────────────────────────────────────────────────────

  useEffect(() => {
    const from = viewRef.current;
    const to = target;
    if (from.cx === to.cx && from.cy === to.cy && from.k === to.k) return;
    setMoving(true);
    // Centre glides, scale moves geometrically: 1→14 then feels like the
    // same speed all the way in, instead of rushing the last few steps.
    const controls = animate(0, 1, {
      duration: reduce ? 0 : 0.95,
      ease: EASE,
      onUpdate: (t) =>
        setView({
          cx: from.cx + (to.cx - from.cx) * t,
          cy: from.cy + (to.cy - from.cy) * t,
          k: from.k * Math.pow(to.k / from.k, t),
        }),
      onComplete: () => {
        setView(to);
        setMoving(false);
      },
    });
    return () => controls.stop();
  }, [target, reduce]);

  return { view, moving };
}

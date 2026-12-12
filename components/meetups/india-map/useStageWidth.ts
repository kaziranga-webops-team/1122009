"use client";

import { type RefObject, useEffect, useState } from "react";

/** The map stage's width in screen pixels, kept up to date as it resizes. */
export function useStageWidth(stageRef: RefObject<HTMLDivElement | null>) {
  const [stageW, setStageW] = useState(0);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    // Measured once now as well: ResizeObserver reports during a rendering
    // frame, and a tab opened in the background gets none — the pins would
    // wait for a width that never came.
    setStageW(el.getBoundingClientRect().width);
    const ro = new ResizeObserver(([entry]) => setStageW(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [stageRef]);

  return stageW;
}

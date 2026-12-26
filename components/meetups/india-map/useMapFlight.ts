"use client";

import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { cubicBezier } from "framer-motion";
import { EASE, FLIGHT_MS, H, HOME, W } from "@/components/meetups/india-map/constants";
import type { View } from "@/components/meetups/india-map/types";

const ease = cubicBezier(...EASE);
const STEPS = 28;

/** Between two views: the centre glides and the scale moves geometrically, so
 *  1→14 feels like the same speed all the way in. */
const between = (from: View, to: View, t: number): View => ({
  cx: from.cx + (to.cx - from.cx) * t,
  cy: from.cy + (to.cy - from.cy) * t,
  k: from.k * Math.pow(to.k / from.k, t),
});

/** Moves a picture drawn at `drawn` to where it belongs in `view`. Percentages, so a resize needs nothing. */
const place = (drawn: View, view: View) =>
  `translate(${((view.k * (drawn.cx - view.cx)) / W) * 100}%, ${((view.k * (drawn.cy - view.cy)) / H) * 100}%) scale(${view.k / drawn.k})`;

/** 0 before `a`, 1 after `b`. */
const ramp = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));

type Flight = { from: View; to: View; anims: Animation[] };

/**
 * The camera. India and the chosen state are each drawn once, as two pictures
 * at their own zoom; a flight only slides, scales and cross-fades them, which
 * the browser does off the main thread. Nothing is redrawn on the way: doing
 * that on every frame is what made the zoom stutter.
 *
 * `leaving` is the state being flown out of, still drawn until the landing.
 */
export function useMapFlight({ focus, target, ready, reduce }: { focus: string | null; target: View; ready: boolean; reduce: boolean | null }) {
  const [landed, setLanded] = useState<string | null>(null);
  /** Counts take-offs; null at rest. */
  const [air, setAir] = useState<{ leaving: string | null; from: View } | null>(null);

  const layers = useRef(new Map<string, { node: HTMLElement; drawn: View }>());
  const flight = useRef<Flight | null>(null);
  const at = useRef<{ focus: string | null; view: View }>({ focus: null, view: HOME });

  /** Ref for one drawn picture: "" is India, otherwise the state's key. */
  const layer = useCallback(
    (key: string, drawn: View) => (node: HTMLElement | null) => {
      if (node) layers.current.set(key, { node, drawn });
      else layers.current.delete(key);
    },
    [],
  );

  // Take-off. Before paint, so the new state never flashes up in its place.
  useLayoutEffect(() => {
    if (!ready || at.current.focus === focus) return;
    const f = flight.current;
    const t = f ? ease(Math.min(1, Number(f.anims[0]?.currentTime ?? 0) / FLIGHT_MS)) : 1;
    const from = f ? between(f.from, f.to, t) : at.current.view;
    const leaving = at.current.focus;
    at.current = { focus, view: target };
    if (reduce) {
      setAir(null);
      setLanded(focus);
    } else setAir({ leaving, from });
  }, [focus, target, ready, reduce]);

  useLayoutEffect(() => {
    if (!air) return;
    const to = at.current.view;
    const views = Array.from({ length: STEPS + 1 }, (_, i) => between(air.from, to, ease(i / STEPS)));
    const anims: Animation[] = [];
    for (const [key, { node, drawn }] of layers.current) {
      // From wherever an interrupted flight left it.
      const was = flight.current ? Number(getComputedStyle(node).opacity) : key === (air.leaving ?? "") ? 1 : 0;
      const frames = views.map((v, i) => {
        const t = i / STEPS;
        // India shows through the middle of every flight; states come in late and go out early.
        const opacity =
          key === ""
            ? Math.max(was * (1 - ramp(t, 0, 0.2)), ramp(t, 0, 0.2)) * (at.current.focus ? 1 - ramp(t, 0.78, 1) : 1)
            : key === at.current.focus
              ? was + (1 - was) * ramp(t, 0.4, 0.78)
              : was * (1 - ramp(t, 0.22, 0.6));
        return { transform: place(drawn, v), opacity };
      });
      anims.push(node.animate(frames, { duration: FLIGHT_MS, fill: "both" }));
    }
    flight.current?.anims.forEach((a) => a.cancel());
    const mine: Flight = { from: air.from, to, anims };
    flight.current = mine;
    const first = anims[0];
    if (first)
      first.onfinish = () => {
        if (flight.current !== mine) return;
        setAir(null);
        setLanded(at.current.focus);
      };
  }, [air]);

  // Landing: the pictures' own styles are now right, so the animations let go.
  useLayoutEffect(() => {
    if (air) return;
    flight.current?.anims.forEach((a) => a.cancel());
    flight.current = null;
  }, [air, landed]);

  return { layer, leaving: air?.leaving ?? null, moving: air !== null || landed !== focus };
}

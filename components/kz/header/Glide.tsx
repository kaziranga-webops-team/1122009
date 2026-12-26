"use client";

import { useRef, useState, type FocusEvent, type PointerEvent } from "react";

type Spot = { on: boolean; moves: boolean; clip?: string };

/**
 * One soft highlight shared by a list of links: it fades in under the first
 * one pointed at, then glides from each to the next, and fades where it is
 * when the pointer leaves. Spread `list` on the (relative) list, render `patch`
 * inside it and mark each link with `data-glide`. Keyboard focus moves it too;
 * a finger does not, as there is nothing to follow.
 */
export function useGlide(radius = 10) {
  const box = useRef<HTMLSpanElement>(null);
  const [spot, setSpot] = useState<Spot>({ on: false, moves: false });

  const goTo = (target: EventTarget) => {
    const link = (target as Element).closest?.("[data-glide]");
    if (!link || !box.current) return;
    const all = box.current.getBoundingClientRect();
    const one = link.getBoundingClientRect();
    const clip = `inset(${one.top - all.top}px ${all.right - one.right}px ${all.bottom - one.bottom}px ${one.left - all.left}px round ${radius}px)`;
    setSpot((was) => (was.on && was.clip === clip ? was : { on: true, moves: was.on, clip }));
  };
  const leave = () => setSpot((was) => ({ ...was, on: false }));

  return {
    list: {
      onPointerOver: (e: PointerEvent) => e.pointerType !== "touch" && goTo(e.target),
      onPointerLeave: leave,
      onFocus: (e: FocusEvent) => e.target.matches(":focus-visible") && goTo(e.target),
      onBlur: (e: FocusEvent) => !e.currentTarget.contains(e.relatedTarget) && leave(),
    },
    patch: <span ref={box} aria-hidden="true" className="kz-glide" data-on={spot.on} data-moves={spot.moves} style={{ clipPath: spot.clip }} />,
  };
}

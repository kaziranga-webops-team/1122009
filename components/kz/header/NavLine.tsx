"use client";

import { useEffect, useState } from "react";

/** The page the line was last drawn under. Every page brings its own header, so this outlives them. */
let drawnFor: string | null = null;

/**
 * The line under the page you are on. It draws itself from the left when you
 * arrive, and simply stays when the next page belongs to the same place (a
 * community, from Internal communities). It takes the link's own colour, so it
 * shows on the cream bar, on the council's crimson and on the dark pages alike.
 */
export default function NavLine({ page }: { page: string }) {
  const [draws] = useState(() => drawnFor !== page);
  useEffect(() => {
    drawnFor = page;
  }, [page]);
  return (
    // The outer span is the line's place, lifted out of the header while pages change (transitions.css), so the last page's line is gone at once.
    <span aria-hidden="true" className="kz-nav-line-place absolute inset-x-2 bottom-1 h-[2px] 2xl:inset-x-3">
      <span className={`block h-full origin-left bg-current ${draws ? "kz-nav-line" : ""}`} />
    </span>
  );
}

/** Leaving for a page with no line of its own (Home) means the next one draws again. */
export function forgetNavLine() {
  drawnFor = null;
}

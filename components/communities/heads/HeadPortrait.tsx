"use client";

import { useId, useState } from "react";
import type { Community } from "@/lib/communities/communities";
import { smallerCopies } from "@/lib/content/api";

/**
 * Someone with no photo yet: a softly lit figure, no face and no hair so it
 * could be anyone, on a deeper shade of their community's colour.
 */
function PersonDrawn({ c }: { c: Pick<Community, "slug" | "bg"> }) {
  const id = useId();
  const deep = `color-mix(in srgb, ${c.bg} 72%, #1c130c)`;
  const light = `color-mix(in srgb, ${c.bg} 74%, #fffaf0)`;
  const tint = `color-mix(in srgb, ${c.bg} 38%, #fffaf0)`;
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full" style={{ background: `radial-gradient(circle at 50% 34%, ${light}, ${deep} 92%)` }}>
      <defs>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.1" stopColor="#fffaf0" />
          <stop offset="1" style={{ stopColor: tint }} />
        </linearGradient>
      </defs>
      <path fill={`url(#${id}b)`} d="M8 101c1-21 12-27 27-31 4-1 6-2.5 6-6V52h18v12c0 3.5 2 5 6 6 15 4 26 10 27 31z" />
      {/* the shade the head throws on the neck */}
      <path style={{ fill: tint }} d="M41 57c4 5 14 5 18 0v7c-4 4.5-14 4.5-18 0z" />
      <ellipse cx="50" cy="39" rx="17" ry="19.5" fill="#fffaf0" />
    </svg>
  );
}

/**
 * A community head's picture, always 4:5 so a row of them lines up: their
 * photo, or a drawn person until there is one. `sizes` is how wide it shows,
 * so a phone takes a phone-sized copy.
 */
export default function HeadPortrait({ name, image, c, sizes, className = "", photoClass = "" }: { name: string; image?: string; c: Pick<Community, "slug" | "bg">; sizes: string; className?: string; photoClass?: string }) {
  const [broken, setBroken] = useState(false);
  return (
    <span className={`relative block aspect-[4/5] overflow-hidden ${className}`}>
      {image && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} {...smallerCopies(image, sizes)} alt={name} referrerPolicy="no-referrer" loading="lazy" decoding="async" onError={() => setBroken(true)} className={`absolute inset-0 h-full w-full object-cover object-top ${photoClass}`} />
      ) : (
        <PersonDrawn c={c} />
      )}
    </span>
  );
}

"use client";

import { motion, type Variants } from "framer-motion";

/**
 * The Study zone's four tool icons, drawn from Lucide's shapes and given a
 * small motion each. They take the state from the card around them
 * (`initial="rest"`, `animate="play"`), so the card decides when they move:
 * on hover or focus, and once when it first scrolls into view.
 */

const svg = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

/** SVG parts turn and scale around their own middle. */
const own = { transformBox: "fill-box" as const, transformOrigin: "center" };
const ease = [0.22, 1, 0.36, 1] as const;

/* Notes: the pen writes a line on the page. */
const pen: Variants = {
  rest: { x: 0, y: 0, rotate: 0 },
  play: { x: [0, -3, 1, -1.5, 0], y: [0, 3, 3.5, 4, 0], rotate: [0, -8, 4, -4, 0], transition: { duration: 0.9, ease } },
};
const ink: Variants = {
  rest: { pathLength: 1, opacity: 1 },
  play: { pathLength: [0, 1], opacity: [0, 1], transition: { duration: 0.7, delay: 0.15, ease } },
};

export function NotesIcon({ className }: { className?: string }) {
  return (
    <svg {...svg} className={className}>
      <path d="M13.4 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.4" />
      <path d="M2 6h4" />
      <path d="M2 10h4" />
      <path d="M2 14h4" />
      <path d="M2 18h4" />
      <motion.path d="M8.5 17.5h7" variants={ink} />
      <motion.path
        variants={pen}
        style={own}
        d="M21.378 5.626a1 1 0 1 0-3.004-3.004l-5.01 5.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z"
      />
    </svg>
  );
}

/* Revision sessions: the screen comes on and the play button pops. */
const pop: Variants = {
  rest: { scale: 1 },
  play: { scale: [1, 0.55, 1.25, 1], transition: { duration: 0.6, ease } },
};
const screen: Variants = {
  rest: { pathLength: 1 },
  play: { pathLength: [0.15, 1], transition: { duration: 0.6, ease } },
};

export function RevisionIcon({ className }: { className?: string }) {
  return (
    <svg {...svg} className={className}>
      <motion.rect x="2" y="3" width="20" height="14" rx="2" variants={screen} />
      <path d="M12 17v4" />
      <path d="M8 21h8" />
      <motion.path
        variants={pop}
        style={own}
        d="M15.033 9.44a.647.647 0 0 1 0 1.12l-4.065 2.352a.645.645 0 0 1-.968-.56V7.648a.645.645 0 0 1 .967-.56z"
      />
    </svg>
  );
}

/* YouTube channels: the player nods and the play button slides on. */
const nod: Variants = {
  rest: { scale: 1, rotate: 0 },
  play: { scale: [1, 1.08, 1], rotate: [0, -4, 0], transition: { duration: 0.5, ease } },
};
const slide: Variants = {
  rest: { x: 0, opacity: 1 },
  play: { x: [-5, 1.5, 0], opacity: [0, 1, 1], transition: { duration: 0.55, delay: 0.1, ease } },
};

export function ChannelsIcon({ className }: { className?: string }) {
  return (
    <svg {...svg} className={className}>
      <motion.path
        variants={nod}
        style={own}
        d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17"
      />
      <motion.path variants={slide} d="m10 15 5-3-5-3z" />
    </svg>
  );
}

/* GPA calculator: the keys are pressed one after another, the total shows. */
const KEYS = [
  [8, 10],
  [12, 10],
  [16, 10],
  [8, 14],
  [12, 14],
  [8, 18],
  [12, 18],
] as const;
const key: Variants = {
  rest: { scale: 1 },
  play: (i: number) => ({ scale: [1, 2.4, 1], transition: { duration: 0.32, delay: i * 0.07, ease } }),
};
const total: Variants = {
  rest: { pathLength: 1 },
  play: { pathLength: [0, 1], transition: { duration: 0.45, delay: 0.5, ease } },
};

export function CalculatorIcon({ className }: { className?: string }) {
  return (
    <svg {...svg} className={className}>
      <rect width="16" height="20" x="4" y="2" rx="2" />
      <motion.line x1="8" x2="16" y1="6" y2="6" variants={total} />
      <line x1="16" x2="16" y1="14" y2="18" />
      {KEYS.map(([x, y], i) => (
        <motion.path key={`${x}-${y}`} d={`M${x} ${y}h.01`} variants={key} custom={i} style={own} />
      ))}
    </svg>
  );
}

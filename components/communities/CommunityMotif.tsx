/**
 * A community's own background drawing, repeated as a quiet pattern: zeros
 * and ones for Binary Minds, circuit traces for Thunder, a chessboard for the
 * Grandmasters Guild, and so on. Drawn in currentColor; set the colour and
 * opacity where it is used. Used behind community heads' cards.
 */
import type { CSSProperties } from "react";

type Tile = { w: number; h: number; body: React.ReactNode };

const S = { fill: "none", stroke: "currentColor", strokeWidth: 1.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

const TILES: Record<string, Tile> = {
  "binary-minds": {
    w: 64,
    h: 40,
    body: (
      <g fill="currentColor" fontFamily="ui-monospace, monospace" fontSize="11" fontWeight="700">
        <text x="2" y="14">1011</text>
        <text x="30" y="34">0110</text>
      </g>
    ),
  },
  codest: { w: 42, h: 48, body: <path {...S} d="M21 2 39 12v22L21 46 3 34V12z" /> },
  thunder: {
    w: 60,
    h: 60,
    body: (
      <g {...S}>
        <path d="M0 15h18l8 8h14M30 60V40l10-10h20M0 45h10l6-6" />
        <circle cx="40" cy="23" r="2.5" fill="currentColor" />
        <circle cx="16" cy="39" r="2.5" fill="currentColor" />
      </g>
    ),
  },
  anveshan: {
    w: 70,
    h: 70,
    body: (
      <g {...S}>
        <ellipse cx="35" cy="35" rx="22" ry="8" />
        <ellipse cx="35" cy="35" rx="22" ry="8" transform="rotate(60 35 35)" />
        <ellipse cx="35" cy="35" rx="22" ry="8" transform="rotate(-60 35 35)" />
        <circle cx="35" cy="35" r="2.5" fill="currentColor" />
      </g>
    ),
  },
  "avatar-esports": {
    w: 56,
    h: 56,
    body: (
      <g {...S}>
        <path d="M10 18v10M5 23h10" />
        <circle cx="40" cy="18" r="3" />
        <path d="m34 38 6 6 6-6-6-6z" />
        <path d="M8 40h8l-4 6z" />
      </g>
    ),
  },
  "grandmasters-guild": {
    w: 40,
    h: 40,
    body: (
      <g fill="currentColor">
        <rect width="20" height="20" />
        <rect x="20" y="20" width="20" height="20" />
      </g>
    ),
  },
  "snap-sphere": {
    w: 80,
    h: 36,
    body: (
      <g>
        <rect x="0" y="6" width="80" height="24" fill="none" stroke="currentColor" strokeWidth="1.4" />
        {[4, 20, 36, 52, 68].map((x) => (
          <g key={x} fill="currentColor">
            <rect x={x} y="0" width="6" height="4" rx="1" />
            <rect x={x} y="32" width="6" height="4" rx="1" />
          </g>
        ))}
      </g>
    ),
  },
  rangmanch: {
    w: 80,
    h: 50,
    body: (
      <g {...S}>
        <path d="M0 10h80M0 18h80M0 26h80" strokeWidth="0.8" />
        <path d="M22 26V8l14-3v18" />
        <ellipse cx="19" cy="27" rx="4" ry="3" fill="currentColor" />
        <ellipse cx="33" cy="24" rx="4" ry="3" fill="currentColor" />
      </g>
    ),
  },
  srijan: {
    w: 70,
    h: 50,
    body: (
      <g {...S} strokeWidth="3" opacity="0.9">
        <path d="M4 36c10-14 22-16 32-6s20 6 28-8" />
      </g>
    ),
  },
  "kaziranga-forum": {
    w: 64,
    h: 54,
    body: (
      <g {...S}>
        <path d="M6 8h26v14H16l-6 6v-6H6z" />
        <path d="M58 30H34v14h14l6 6v-6h4z" />
      </g>
    ),
  },
  "kazi-street": { w: 80, h: 50, body: <path {...S} d="M2 44 18 30l12 8 18-20 14 10 16-18M64 10h12v12" /> },
  // lines of verse, and a nib
  abhivyakti: {
    w: 72,
    h: 48,
    body: (
      <g {...S}>
        <path d="M4 10c5-5 8 5 13 0s8 5 13 0 8 5 13 0M4 22c5-5 8 5 13 0s8 5 13 0M4 34c5-5 8 5 13 0s8 5 13 0 8 5 13 0" />
        <path d="m62 14 5 9-5 10-5-10zM62 23v10" />
      </g>
    ),
  },
  // question marks and jigsaw pieces
  "operation-decode": {
    w: 68,
    h: 56,
    body: (
      <g {...S}>
        <path d="M8 14c0-9 14-9 14 0 0 6-7 5-7 12" />
        <circle cx="15" cy="32" r="1.4" fill="currentColor" />
        <path d="M38 24h8c-3-7 9-7 6 0h8v8c7-3 7 9 0 6v8H38z" />
      </g>
    ),
  },
  parakram: { w: 40, h: 30, body: <path {...S} strokeWidth="2" d="m6 22 14-10 14 10M6 12 20 2l14 10" /> },
  "divine-quest": {
    w: 70,
    h: 70,
    body: (
      <g {...S}>
        <circle cx="35" cy="35" r="7" />
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i * Math.PI) / 6;
          // rounded, so the server and the browser write the same numbers (no hydration mismatch)
          const r = (n: number) => Math.round(n * 100) / 100;
          return <path key={i} d={`M${r(35 + Math.cos(a) * 12)} ${r(35 + Math.sin(a) * 12)}L${r(35 + Math.cos(a) * 20)} ${r(35 + Math.sin(a) * 20)}`} />;
        })}
      </g>
    ),
  },
};

export default function CommunityMotif({ slug, className = "", style }: { slug: string; className?: string; style?: CSSProperties }) {
  const t = TILES[slug];
  if (!t) return null;
  const id = `motif-${slug}`;
  return (
    <svg aria-hidden="true" className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} style={style}>
      <defs>
        <pattern id={id} width={t.w} height={t.h} patternUnits="userSpaceOnUse" patternTransform="rotate(-8)">
          {t.body}
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

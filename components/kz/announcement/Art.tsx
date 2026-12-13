/* ═══ ANNOUNCEMENT ARTWORK ═══════════════════════════════════════════════
 * The little drawings that ride with each look. CHANGE THESE FOR EACH BIG
 * ANNOUNCEMENT: they should echo the event's own branding.
 *   Now: Margazhi 27 (margazhi.iitmparadox.org): a plane on a dashed flight
 *   path and its yellow, pink and outline stars, on the "sky" look.
 * Keep them decorative (aria-hidden) and in the look's colours. The text,
 * link, look and dates are not set here: super admins edit those in the
 * portal (Announcements → Website bar).
 * ════════════════════════════════════════════════════════════════════════ */

const STAR = "M12 2.6l2.75 5.9 6.45.78-4.76 4.43 1.24 6.38L12 16.9l-5.68 3.19 1.24-6.38L2.8 9.28l6.45-.78z";

/** A five-pointed star, filled or (outline) drawn, like Margazhi's. */
export function Star({ color, outline, className, style }: { color: string; outline?: boolean; className?: string; style?: React.CSSProperties }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className} style={style}>
      <path
        d={STAR}
        fill={outline ? "none" : color}
        stroke={color}
        strokeWidth={outline ? 1.6 : 1}
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** The plane (Material Design "flight" icon, Apache 2.0), pointing along its path. */
function Plane({ x, y, size, angle }: { x: number; y: number; size: number; angle: number }) {
  return (
    <svg x={x} y={y} width={size} height={size} viewBox="0 0 24 24" overflow="visible">
      <path
        transform={`rotate(${angle} 12 12)`}
        d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"
        fill="#1683d8"
      />
    </svg>
  );
}

/** In the strip: a short dashed trail and the plane. */
export function BarTrail() {
  return (
    <svg aria-hidden="true" viewBox="0 0 64 20" className="h-5 w-16 shrink-0" fill="none">
      <path d="M2 14 C 14 4, 26 18, 40 9" stroke="#1683d8" strokeWidth="1.5" strokeDasharray="3 3" strokeLinecap="round" />
      <Plane x={42} y={-1} size={20} angle={68} />
    </svg>
  );
}

/** On the card: a long looping flight path ending in the plane, which drifts gently. */
export function CardFlight({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 360 140" className={`pointer-events-none ${className}`} fill="none">
      <path
        d="M6 126 C 80 132, 108 74, 156 84 C 198 93, 186 124, 160 117 C 132 110, 164 52, 230 46 C 276 42, 300 28, 328 16"
        stroke="#1683d8"
        strokeWidth="2"
        strokeDasharray="6 7"
        strokeLinecap="round"
        opacity="0.8"
      />
      <g className="kz-plane-drift">
        <Plane x={318} y={-6} size={36} angle={62} />
      </g>
    </svg>
  );
}

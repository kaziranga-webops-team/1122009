'use client';

/** A silk tassel: knot, gold binding and a red fringe. */
export function Tassel({ size = 22, className }: { size?: number; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 22 40" width={size} height={(size * 40) / 22} className={className}>
      <circle cx="11" cy="5" r="4.5" fill="var(--kz-red, #c8102e)" />
      <path d="M7.5 8h7l1.5 6h-10z" fill="var(--kz-red, #c8102e)" />
      <rect x="5" y="13" width="12" height="4" rx="1" fill="var(--kz-marigold, #f6b51e)" />
      <path d="M5 17h12l2 21H3z" fill="var(--kz-red, #c8102e)" />
      <g stroke="var(--kz-marigold, #f6b51e)" strokeWidth="0.8" opacity="0.8">
        <path d="M7 18l-1.5 19M10 18l-.5 19M13 18l.5 19M16 18l1.5 19" />
      </g>
    </svg>
  );
}

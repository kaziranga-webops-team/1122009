import type { CSSProperties, ReactNode } from "react";

/** Gamosa weave band — opens a chapter. */
export function Gamosa({ thin = false, dark = false, className = "" }: { thin?: boolean; dark?: boolean; className?: string }) {
  return <div aria-hidden="true" className={`kz-gamosa ${thin ? "kz-gamosa--thin" : ""} ${dark ? "kz-gamosa--dark" : ""} ${className}`} />;
}

const BURST_RAYS = ["#e2387a", "#f6b51e", "#2343b8", "#c8102e", "#f6b51e", "#0f5e48"];

/** A sale-sticker sunburst of coloured rays, from the poster shop. */
export function Burst({ className = "", rays = 24, colors = BURST_RAYS }: { className?: string; rays?: number; colors?: string[] }) {
  const paths = Array.from({ length: rays }, (_, i) => {
    const a = (i / rays) * Math.PI * 2;
    const b = ((i + 0.5) / rays) * Math.PI * 2;
    const c = ((i + 1) / rays) * Math.PI * 2;
    const r = i % 2 ? 50 : 41;
    const inner = 13;
    const p = (ang: number, rad: number) => `${(50 + Math.cos(ang) * rad).toFixed(2)} ${(50 + Math.sin(ang) * rad).toFixed(2)}`;
    return { d: `M${p(a, inner)}L${p(b, r)}L${p(c, inner)}Z`, fill: colors[i % colors.length] };
  });
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" className={className}>
      {paths.map((p, i) => (
        <path key={i} d={p.d} fill={p.fill} />
      ))}
    </svg>
  );
}

/** A post-office cancellation mark, its words running round the ring. */
export function Postmark({
  top = "KAZIRANGA HOUSE",
  bottom = "ASSAM · INDIA",
  center,
  color = "#c8102e",
  className = "",
  style,
}: {
  top?: string;
  bottom?: string;
  center: ReactNode;
  color?: string;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span aria-hidden="true" className={`relative inline-grid aspect-square place-items-center ${className}`} style={{ color, ...style }}>
      <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full">
        <defs>
          <path id="pm-top" d="M18 60a42 42 0 0 1 84 0" />
          <path id="pm-bot" d="M14 60a46 46 0 0 0 92 0" />
        </defs>
        <circle cx="60" cy="60" r="56" fill="none" stroke="currentColor" strokeWidth="3" />
        <circle cx="60" cy="60" r="31" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <text fill="currentColor" style={{ font: "11px var(--kz-f-sign)", letterSpacing: "0.12em" }}>
          <textPath href="#pm-top" startOffset="50%" textAnchor="middle">
            {top}
          </textPath>
        </text>
        <text fill="currentColor" style={{ font: "11px var(--kz-f-sign)", letterSpacing: "0.12em" }}>
          <textPath href="#pm-bot" startOffset="50%" textAnchor="middle">
            {bottom}
          </textPath>
        </text>
      </svg>
      <span className="relative text-center font-[family-name:var(--kz-f-sign)] text-[0.62em] leading-tight">{center}</span>
    </span>
  );
}

/** A chapter title in Yatra One, printed slightly off-register in a second colour. */
export function ChapterTitle({
  children,
  as: Tag = "h2",
  className = "",
  offset = "rgba(200,16,46,0.28)",
}: {
  children: ReactNode;
  as?: "h1" | "h2" | "h3";
  className?: string;
  offset?: string;
}) {
  return (
    <Tag className={`kz-h2 kz-offset max-w-4xl ${className}`} style={{ ["--offset" as string]: offset }}>
      {children}
    </Tag>
  );
}


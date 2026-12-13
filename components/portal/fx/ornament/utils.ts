/* ─── helpers ─────────────────────────────────────────────────────────── */

/** An SVG string as a CSS url() (safe for any characters). */
export function svgUrl(svg: string): string {
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

const f = (n: number) => n.toFixed(2);

/** One alpana / rangoli petal as an SVG path, pointing out from (cx, cy) at `angle`. */
export function petal(cx: number, cy: number, angle: number, r0: number, r1: number, width: number): string {
  const a = angle;
  const x0 = cx + Math.cos(a) * r0;
  const y0 = cy + Math.sin(a) * r0;
  const x1 = cx + Math.cos(a) * r1;
  const y1 = cy + Math.sin(a) * r1;
  const mid = (r0 + r1) / 2;
  const nx = -Math.sin(a) * width;
  const ny = Math.cos(a) * width;
  const mx = cx + Math.cos(a) * mid;
  const my = cy + Math.sin(a) * mid;
  return `M${f(x0)} ${f(y0)}Q${f(mx + nx)} ${f(my + ny)} ${f(x1)} ${f(y1)}Q${f(mx - nx)} ${f(my - ny)} ${f(x0)} ${f(y0)}Z`;
}

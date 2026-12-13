/* ─── helpers (all on a 100 viewBox, centre 50,50) ─── */

const C = 50;
export const ring = (n: number, offset = 0) => Array.from({ length: n }, (_, i) => (i * 360) / n + offset);
const rad = (deg: number) => ((deg - 90) * Math.PI) / 180;
export const px = (r: number, deg: number) => +(C + Math.cos(rad(deg)) * r).toFixed(2);
export const py = (r: number, deg: number) => +(C + Math.sin(rad(deg)) * r).toFixed(2);
/** A petal pointing up from radius r1 to r2, half-width w (100 viewBox). */
export const petal = (r1: number, r2: number, w: number) => {
  const y1 = C - r1;
  const y2 = C - r2;
  const h = r2 - r1;
  return `M${C} ${y1}C${C + w} ${y1 - h * 0.3} ${C + w * 0.8} ${y2 + h * 0.25} ${C} ${y2}C${C - w * 0.8} ${y2 + h * 0.25} ${C - w} ${y1 - h * 0.3} ${C} ${y1}Z`;
};
export const star8 = (R: number) => {
  const r = (R * Math.cos(Math.PI / 4)) / Math.cos(Math.PI / 8);
  return (
    'M' +
    Array.from({ length: 16 }, (_, i) => {
      const a = (i * Math.PI) / 8 - Math.PI / 2;
      const d = i % 2 ? r : R;
      return `${(C + Math.cos(a) * d).toFixed(2)} ${(C + Math.sin(a) * d).toFixed(2)}`;
    }).join('L') +
    'Z'
  );
};

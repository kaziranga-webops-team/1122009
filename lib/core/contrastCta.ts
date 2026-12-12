// ─────────────────────────────────────────────────────────────────────────────
// A call-to-action colour that stands out on a given background.
//
// The hue is the background's complement (opposite on the colour wheel), so a
// marigold page gets a deep blue button and a red page a mint one. Its
// lightness is then pushed away from the background's, keeping whichever of a
// light or a dark version contrasts more (WCAG asks 3:1 for a control against
// what surrounds it), and the label takes ink or white, whichever reads better.
// ─────────────────────────────────────────────────────────────────────────────

const INK = "#1c130c";
const WHITE = "#ffffff";

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.replace(/./g, (c) => c + c) : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHsl([r, g, b]: [number, number, number]): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

function hslToHex(h: number, s: number, l: number): string {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return "#" + [f(0), f(8), f(4)].map((x) => Math.round(x * 255).toString(16).padStart(2, "0")).join("");
}

function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

/** The button colour and its label colour for a background. */
export function contrastCta(bg: string): { bg: string; ink: string } {
  const [h, s] = rgbToHsl(hexToRgb(bg));
  const hue = (h + 180) % 360;
  // A grey or near-black background has no real hue: use the house marigold.
  const sat = s < 0.15 ? 0.9 : Math.max(0.6, Math.min(0.85, s));
  const pick = s < 0.15 ? ["#f6b51e"] : [0.22, 0.3, 0.74, 0.84].map((l) => hslToHex(hue, sat, l));
  const button = pick.reduce((best, c) => (contrast(c, bg) > contrast(best, bg) ? c : best));
  const ink = contrast(button, INK) >= contrast(button, WHITE) ? INK : WHITE;
  return { bg: button, ink };
}

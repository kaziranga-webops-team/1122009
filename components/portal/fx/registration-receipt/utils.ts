function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Barcode bar widths (1–3px) and gaps, seeded by the registration id. */
export function bars(id: string, n = 46) {
  let s = hash(id) || 1;
  return Array.from({ length: n }, () => {
    s = (s * 1103515245 + 12345) >>> 0;
    return { w: 1 + (s % 3), gap: 1 + ((s >> 3) % 2) };
  });
}

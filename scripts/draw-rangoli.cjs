/**
 * Draws the powder rangoli behind the home page's hero postcard and saves it
 * as public/images/hero/rangoli.webp (transparent, so the cloth shows
 * through).
 *
 *   node scripts/draw-rangoli.cjs            the festive colours (used)
 *   node scripts/draw-rangoli.cjs quiet      marigold, leaf green and white
 *
 * Drawn as a real floor rangoli is: from a lotus heart outward in eight-fold
 * symmetry, each shape filled with one powder and outlined in rice flour.
 * What makes it read as powder rather than vector art is the "powder" filter
 * below: a slow wobble (a hand, not a compass), grainy rough edges, a little
 * spilled dust, a speckled body and a soft relief lit from the top left.
 * Each motif also gets a seeded, tiny hand-jitter. The filter is far too
 * heavy to run in every visitor's browser, so it is rendered once, here,
 * with sharp (already installed with Next.js). No lamps: by request.
 */
const C = 300;
const f = (n) => +n.toFixed(2);

function rng(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const POWDER = {
  white: "#fffaf0",
  pink: "#ea1f7d",
  pinkLight: "#ff8cc0",
  orange: "#f6661a",
  yellow: "#ffc51f",
  lemon: "#ffe66b",
  green: "#1f9b3c",
  parrot: "#7cc847",
  blue: "#1f4fd6",
  sky: "#3fb1ee",
  purple: "#6b2fae",
  teal: "#10a6a0",
};

const ring = (n, off = 0) => Array.from({ length: n }, (_, i) => (i * 360) / n + off);

// Lotus/leaf petal pointing up from radius r0 to tip r1, half width w.
const petal = (r0, r1, w, belly = 0.62) => {
  const L = r1 - r0, a = C - r0;
  return `M${C} ${f(a)}C${f(C + w)} ${f(a - L * 0.1)} ${f(C + w * 1.05)} ${f(a - L * belly)} ${C} ${f(C - r1)}C${f(C - w * 1.05)} ${f(a - L * belly)} ${f(C - w)} ${f(a - L * 0.1)} ${C} ${f(a)}Z`;
};
// Rounded petal (sunburst ray with a round end).
const ray = (r0, r1, w) => {
  const a = C - r0, b = C - r1;
  return `M${f(C - w * 0.35)} ${f(a)}L${f(C - w)} ${f(b + w)}A${w} ${w} 0 0 1 ${f(C + w)} ${f(b + w)}L${f(C + w * 0.35)} ${f(a)}Z`;
};
// Peacock-feather eye: a teardrop pointing outward.
const drop = (rc, R, len) => {
  const y = C - rc;
  return `M${C} ${f(y - len)}C${f(C + R * 0.9)} ${f(y - len * 0.55)} ${f(C + R)} ${f(y - R * 0.2)} ${f(C + R)} ${f(y)}A${R} ${R} 0 0 1 ${f(C - R)} ${f(y)}C${f(C - R)} ${f(y - R * 0.2)} ${f(C - R * 0.9)} ${f(y - len * 0.55)} ${C} ${f(y - len)}Z`;
};
const arch = (r, half) => `M${f(C - half)} ${f(C - r)}A${half} ${half} 0 0 1 ${f(C + half)} ${f(C - r)}Z`;

function build({ px = 900, bg = null, seed = 7, palette = "festive" } = {}) {
  const rand = rng(seed);
  const j = (amt) => (rand() - 0.5) * 2 * amt; // jitter
  const P = POWDER;
  const quiet = palette === "quiet";
  // hand-drawn group: tiny rotation / scale / offset per motif
  const hand = (a, inner, k = 1) =>
    `<g transform="translate(${f(j(0.9 * k))} ${f(j(0.9 * k))}) rotate(${f(a + j(0.9 * k))} ${C} ${C}) translate(${C} ${C}) scale(${f(1 + j(0.018 * k))}) translate(${-C} ${-C})">${inner}</g>`;
  const OUT = `stroke="${P.white}" stroke-width="2.6" stroke-linejoin="round"`;

  let defs = "";
  const grad = (id, stops, vertical = true) => {
    defs += `<linearGradient id="${id}" x1="0" y1="1" x2="0" y2="0">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("")}</linearGradient>`;
    return `url(#${id})`;
  };
  const gLotusOuter = grad("lo", quiet ? [[0, P.orange], [0.55, P.yellow], [1, P.lemon]] : [[0, P.pink], [0.6, P.pinkLight], [1, P.white]]);
  const gLotusInner = grad("li", [[0, P.orange], [1, P.yellow]]);
  const gRay = grad("ry", quiet ? [[0, P.yellow], [1, P.white]] : [[0, P.orange], [0.55, P.yellow], [1, P.lemon]]);
  const gBig = grad("bg", quiet ? [[0, P.green], [0.6, P.parrot], [1, P.lemon]] : [[0, P.blue], [0.55, P.sky], [1, P.white]]);
  const gBigIn = grad("bi", quiet ? [[0, P.yellow], [1, P.white]] : [[0, P.purple], [1, P.pink]]);
  const gArch = grad("ar", quiet ? [[0, P.orange], [1, P.yellow]] : [[0, P.pink], [1, P.pinkLight]]);

  // The powder: low-frequency wobble, grainy rough edges, spilled dust,
  // speckled body and a soft relief lit from the top left.
  defs += `
  <filter id="powder" x="-6%" y="-6%" width="112%" height="112%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="2" seed="5" result="warp"/>
    <feDisplacementMap in="SourceGraphic" in2="warp" scale="7" xChannelSelector="R" yChannelSelector="G" result="wobble"/>
    <feTurbulence type="fractalNoise" baseFrequency="0.95" numOctaves="3" seed="11" result="fine"/>
    <feDisplacementMap in="wobble" in2="fine" scale="3.4" xChannelSelector="G" yChannelSelector="B" result="rough"/>
    <feGaussianBlur in="rough" stdDeviation="2.4" result="halo"/>
    <feColorMatrix in="fine" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  4.2 0 0 0 -2.45" result="sparse"/>
    <feComposite in="halo" in2="sparse" operator="in" result="dust"/>
    <feColorMatrix in="fine" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -3.3 0 0 0 2.85" result="holes"/>
    <feComposite in="rough" in2="holes" operator="in" result="grainy"/>
    <feGaussianBlur in="rough" stdDeviation="1.6" result="soft"/>
    <feComposite in="soft" in2="fine" operator="arithmetic" k1="0" k2="0.85" k3="0.4" k4="0" result="height"/>
    <feDiffuseLighting in="height" surfaceScale="2.2" diffuseConstant="1.32" lighting-color="#ffffff" result="lit">
      <feDistantLight azimuth="225" elevation="52"/>
    </feDiffuseLighting>
    <feComposite in="lit" in2="grainy" operator="in" result="litIn"/>
    <feBlend in="litIn" in2="grainy" mode="multiply" result="shaded"/>
    <feMerge><feMergeNode in="dust"/><feMergeNode in="shaded"/></feMerge>
  </filter>
`;

  let art = "";
  // Ring E: outer rice dots and small marigold flowers
  art += ring(64).map((a) => hand(a, `<circle cx="${C}" cy="${C - 262}" r="3.1" fill="${P.white}"/>`, 0.6)).join("");
  // Ring D: arches with a yellow inner arch and a dot
  art += ring(30).map((a) => hand(a, `<path d="${arch(232, 23.5)}" fill="${gArch}" ${OUT}/><path d="${arch(232, 13)}" fill="${quiet ? P.white : P.yellow}" ${OUT}/><circle cx="${C}" cy="${C - 251}" r="2.8" fill="${P.white}"/>`, 0.6)).join("");
  // dotted line of rice under the arches
  art += ring(96).map((a) => hand(a, `<circle cx="${C}" cy="${C - 224}" r="2" fill="${P.white}"/>`, 0.4)).join("");
  // Ring C: 8 great petals, with a purple-pink heart and dot vein
  art += ring(8).map((a) => hand(a, `<path d="${petal(100, 214, 37)}" fill="${gBig}" ${OUT}/><path d="${petal(112, 184, 20)}" fill="${gBigIn}" ${OUT}/>` + [128, 145, 160].map((r, i) => `<circle cx="${C}" cy="${C - r}" r="${[3.2, 2.8, 2.4][i]}" fill="${P.white}"/>`).join(""))).join("");
  // peacock-feather eyes between the great petals
  art += ring(8, 22.5).map((a) => hand(a,
    `<path d="M${C} ${C - 150}V${C - 104}" stroke="${quiet ? P.parrot : P.green}" stroke-width="4.5" stroke-linecap="round"/>` +
    `<path d="${drop(168, 21, 58)}" fill="${quiet ? P.parrot : P.green}" ${OUT}/>` +
    `<path d="${drop(168, 15.5, 43)}" fill="${P.yellow}"/>` +
    `<path d="${drop(168, 11.5, 32)}" fill="${quiet ? P.green : P.teal}"/>` +
    `<path d="${drop(168, 7.5, 21)}" fill="${quiet ? P.orange : P.blue}"/>` +
    `<circle cx="${C}" cy="${C - 168}" r="3.8" fill="${quiet ? P.white : P.purple}"/>`)).join("");
  // Ring B: dotted rice circle
  art += ring(48).map((a) => hand(a, `<circle cx="${C}" cy="${C - 98}" r="2.4" fill="${P.white}"/>`, 0.4)).join("");
  // Ring A: sunburst of 16 rays
  art += ring(16, 11.25).map((a) => hand(a, `<path d="${ray(44, 92, 12.5)}" fill="${gRay}" ${OUT}/>`, 0.8)).join("");
  // centre lotus: 8 outer petals, 8 inner, a heart
  art += ring(8).map((a) => hand(a, `<path d="${petal(14, 70, 20, 0.58)}" fill="${gLotusOuter}" ${OUT}/>`, 0.6)).join("");
  art += ring(8, 22.5).map((a) => hand(a, `<path d="${petal(12, 44, 12, 0.58)}" fill="${gLotusInner}" ${OUT}/>`, 0.6)).join("");
  art += `<circle cx="${C}" cy="${C}" r="15" fill="${quiet ? P.orange : P.yellow}" ${OUT}/>`;
  art += ring(10).map((a) => `<g transform="rotate(${a} ${C} ${C})"><circle cx="${C}" cy="${C - 9}" r="2" fill="${quiet ? P.white : P.orange}"/></g>`).join("");
  art += `<circle cx="${C}" cy="${C}" r="3.5" fill="${P.white}"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="${px}" height="${px}"><defs>${defs}</defs>${bg ? `<rect width="600" height="600" fill="${bg}"/>` : ""}<g filter="url(#powder)">${art}</g></svg>`;
}

module.exports = { build };

if (require.main === module) {
  const sharp = require("sharp");
  const path = require("node:path");
  const palette = process.argv[2] === "quiet" ? "quiet" : "festive";
  const out = path.join(__dirname, "..", "public", "images", "hero", palette === "quiet" ? "rangoli-quiet.webp" : "rangoli.webp");
  sharp(Buffer.from(build({ px: 960, palette })))
    .webp({ quality: 62, alphaQuality: 70, effort: 6 })
    .toFile(out)
    .then((info) => console.log(`Saved ${path.relative(process.cwd(), out)} (${Math.round(info.size / 1024)} KB)`));
}

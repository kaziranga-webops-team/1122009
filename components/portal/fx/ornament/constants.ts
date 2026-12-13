/**
 * Ornament kit for the FX components: small inline-SVG pieces of Indian and
 * Assamese craft that the FX components dress themselves in. One file per
 * piece in this folder:
 *
 *  - WeaveBand      gamosa / mekhela-chador / truck-art woven trims (x or y)
 *  - AlpanaCorner   a quarter alpana: lotus petals, rings and kolam dots
 *  - RangoliMedallion  a full rosette for "success" moments and card backs
 *  - JaaliOverlay   pierced-stone lattice as a faint texture (theme coloured)
 *  - JharokhaFrame  cusped window arch for avatars / initials
 *  - KolamRule      a dotted, looped divider line
 *  - Diya, Tassel   pull-cord ends
 *  - PaperBurst     marigold / gamosa-red paper bits or petals flying out
 *
 * These are deliberately local to components/portal/fx so the FX kit has no
 * hard dependency on another agent's work. When components/portal/patterns/
 * lands, the shared versions there can replace these one for one (see the
 * README in the fx folder for the mapping).
 *
 * Colour: anything that must follow light/dark uses `currentColor` (through
 * CSS masks) or portal tokens; the woven trims keep their real thread
 * colours, which read on both grounds like an actual border sewn on.
 */

const P = {
  red: '#c8102e',
  cream: '#f5e9cf',
  ink: '#1c130c',
  green: '#0f5e48',
  deep: '#0a3b2f',
  gold: '#e3a936',
  brass: '#9c5d14',
  marigold: '#f6b51e',
  rani: '#e2387a',
  cobalt: '#2343b8',
};

/* ─── Woven bands ─────────────────────────────────────────────────────── */

/** Gamosa: red bars and the woven lozenge, on raw cotton (same art as .kz-gamosa). */
const GAMOSA_TILE = `<g fill='${P.red}'><rect y='0' width='48' height='4'/><rect y='7' width='48' height='1.2'/><rect y='25.8' width='48' height='1.2'/><rect y='30' width='48' height='4'/><path d='M22 10h4v2h2v2h2v2h2v2h-2v2h-2v2h-2v2h-4v-2h-2v-2h-2v-2h-2v-2h2v-2h2v-2h2z'/><rect x='0' y='16' width='6' height='2'/><rect x='42' y='16' width='6' height='2'/><rect x='9' y='16' width='2' height='2'/><rect x='13' y='16' width='2' height='2'/><rect x='33' y='16' width='2' height='2'/><rect x='37' y='16' width='2' height='2'/></g><path d='M23 14h2v2h2v2h-2v2h-2v-2h-2v-2h2z' fill='${P.cream}'/>`;

/** Mekhela-chador border: muga-gold temple teeth and a lozenge on red silk. */
const MEKHELA_TILE = `<rect width='40' height='22' fill='${P.red}'/><g fill='${P.gold}'><rect y='1' width='40' height='1.4'/><rect y='19.6' width='40' height='1.4'/><path d='M0 3.4h8l-4 4zM8 3.4h8l-4 4zM16 3.4h8l-4 4zM24 3.4h8l-4 4zM32 3.4h8l-4 4z'/><path d='M0 18.6h8l-4-4zM8 18.6h8l-4-4zM16 18.6h8l-4-4zM24 18.6h8l-4-4zM32 18.6h8l-4-4z'/><path d='M20 7.2l3.8 3.8-3.8 3.8-3.8-3.8z'/></g><path d='M20 9.6l1.4 1.4-1.4 1.4-1.4-1.4z' fill='${P.green}'/><circle cx='6' cy='11' r='1.1' fill='${P.cream}'/><circle cx='34' cy='11' r='1.1' fill='${P.cream}'/>`;

/** Truck-art: painted chevron bunting with mirror dots. */
const TRUCK_TILE = `<rect width='36' height='16' fill='${P.ink}'/><path d='M0 0h12l-6 9z' fill='${P.rani}'/><path d='M12 0h12l-6 9z' fill='${P.marigold}'/><path d='M24 0h12l-6 9z' fill='${P.cobalt}'/><path d='M6 16l6-6 6 6z' fill='${P.green}'/><path d='M18 16l6-6 6 6z' fill='${P.red}'/><path d='M30 16l6-6v6zM0 16v-6l6 6z' fill='${P.marigold}'/><circle cx='6' cy='3' r='1.2' fill='${P.cream}'/><circle cx='18' cy='3' r='1.2' fill='${P.ink}'/><circle cx='30' cy='3' r='1.2' fill='${P.cream}'/>`;

export const TILES = {
  gamosa: { svg: GAMOSA_TILE, w: 48, h: 34, ground: 'var(--kz-cream, #f5e9cf)' },
  mekhela: { svg: MEKHELA_TILE, w: 40, h: 22, ground: P.red },
  truck: { svg: TRUCK_TILE, w: 36, h: 16, ground: P.ink },
} as const;

export type WeaveKind = keyof typeof TILES;

/* ─── Button tones (shared by the FX buttons) ────────────────────────── */

export type FxButtonTone = 'red' | 'forest' | 'ink' | 'marigold';

export const BUTTON_TONE: Record<FxButtonTone, { bg: string; fg: string; fill: string }> = {
  red: { bg: 'var(--kz-red, #c8102e)', fg: '#fff', fill: 'var(--kz-marigold, #f6b51e)' },
  forest: { bg: 'var(--kz-green, #0f5e48)', fg: 'var(--kz-cream, #f5e9cf)', fill: 'var(--kz-marigold, #f6b51e)' },
  ink: { bg: 'var(--kz-ink, #1c130c)', fg: 'var(--kz-cream, #f5e9cf)', fill: 'var(--kz-red, #c8102e)' },
  marigold: { bg: 'var(--kz-marigold, #f6b51e)', fg: 'var(--kz-ink, #1c130c)', fill: 'var(--kz-red, #c8102e)' },
};

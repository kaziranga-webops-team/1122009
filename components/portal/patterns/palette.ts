/**
 * The house palette for ornament.
 *
 * KZ holds the fixed poster-shop colours (the same as --kz-* in app/styles/site/kz.css):
 * use them for things that are "cloth" or "painted tin" and keep their
 * colours at night too (gamosa, mekhela, truck art, spot illustrations).
 *
 * INK holds theme-aware colours read from the portal tokens, for line
 * ornament that has to re-ink itself in dark mode (alpana, kolam, dividers).
 */
export const KZ = {
  red: '#c8102e',
  marigold: '#f6b51e',
  rani: '#e2387a',
  cobalt: '#2343b8',
  forest: '#0f5e48',
  deep: '#0a3b2f',
  ink: '#1c130c',
  cream: '#f5e9cf',
  ivory: '#fffaf0',
  brass: '#9c5d14',
  brassLight: '#e3a936',
  goldSoft: '#f2c66b',
  muga: '#efd498',
  indigo: '#1d2a5b',
  sage: '#96b4a5',
  terracotta: '#b4532a',
  leaf: '#2f7d55',
  slate: '#8a9a90',
} as const;

export const INK = {
  ornament: 'rgb(var(--ornament))',
  ornament2: 'rgb(var(--ornament-2))',
  line: 'rgb(var(--motif-line))',
  ink: 'rgb(var(--ink))',
  surface: 'rgb(var(--surface))',
  raised: 'rgb(var(--surface-raised))',
} as const;

export type Tone = 'ornament' | 'gamosa' | 'forest' | 'brass' | 'marigold' | 'rani' | 'cobalt' | 'ink';

/** A colour for a `tone` prop, as a CSS colour string. */
export const toneColor = (tone: Tone): string =>
  ({
    ornament: INK.ornament,
    gamosa: 'rgb(var(--gamosa))',
    forest: 'rgb(var(--brand))',
    brass: 'rgb(var(--ornament-2))',
    marigold: 'rgb(var(--marigold))',
    rani: 'rgb(var(--rani))',
    cobalt: 'rgb(var(--cobalt))',
    ink: INK.ink,
  })[tone];

/**
 * The leaderboard's two skins. `site` paints with the public site's fixed kz
 * colours (it lives on the cream poster pages); `portal` uses the portal
 * tokens so it follows light and dark mode. The podium steps themselves are
 * "painted tin" and keep their colours in both.
 */
export type LeaderboardVariant = 'site' | 'portal';

export interface LeaderboardSkin {
  shell: string;
  ink: string;
  muted: string;
  faint: string;
  eyebrow: string;
  title: string;
  hairline: string;
  track: string;
  bar: string;
  barHighlight: string;
  rowHighlight: string;
  tag: string;
  details: string;
  focus: string;
  offset: string;
  stageBase: string;
}

export const SKINS: Record<LeaderboardVariant, LeaderboardSkin> = {
  site: {
    shell: 'border-2 border-[#1c130c] bg-[#fbf3df] text-[#1c130c]',
    ink: 'text-[#1c130c]',
    muted: 'text-[#5e4a35]',
    faint: 'text-[#5e4a35]/80',
    eyebrow: 'kz-sign text-[#c8102e]',
    title: 'kz-h2',
    hairline: 'border-[#1c130c]/15',
    track: 'bg-[#1c130c]/[0.08]',
    bar: 'bg-[#0f5e48]',
    barHighlight: 'bg-[#c8102e]',
    rowHighlight: 'bg-[#f6b51e]/20 ring-2 ring-inset ring-[#c8102e]',
    tag: 'bg-[#c8102e] text-white',
    details: 'border-[#1c130c]/20 bg-[#f5e9cf]',
    focus: 'kz-focus',
    offset: 'shadow-[4px_4px_0_#1c130c]',
    stageBase: 'bg-[#1c130c]',
  },
  portal: {
    shell: 'rounded-2xl border border-hairline bg-surface-raised text-ink',
    ink: 'text-ink',
    muted: 'text-ink-muted',
    faint: 'text-ink-faint',
    eyebrow: 'ed-label text-[rgb(var(--gamosa))]',
    title: 'font-display',
    hairline: 'border-hairline',
    track: 'bg-surface-sunken',
    bar: 'bg-brand',
    barHighlight: 'bg-[rgb(var(--gamosa))]',
    rowHighlight: 'bg-[rgb(var(--marigold)/0.12)] ring-1 ring-inset ring-[rgb(var(--marigold))]',
    tag: 'bg-[rgb(var(--gamosa))] text-white',
    details: 'border-hairline bg-surface-sunken',
    focus: 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--brand))]',
    offset: 'shadow-[4px_4px_0_rgb(var(--offset-ink))]',
    stageBase: 'bg-[rgb(var(--ink))]',
  },
};

/** Gold, silver, bronze — as marigold, brass-light and brass. */
export const MEDAL = {
  1: { face: '#f6b51e', cap: '#d99a0b', text: '#1c130c', label: 'Gold' },
  2: { face: '#e3a936', cap: '#c08a22', text: '#1c130c', label: 'Silver' },
  3: { face: '#9c5d14', cap: '#7a470d', text: '#f5e9cf', label: 'Bronze' },
} as const;

/** A row of temple teeth under each step's cap, as a tiny data-URI tile. */
export const TEMPLE_TEETH =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='7'%3E%3Cpath d='M0 0h12L6 7z' fill='%231c130c' fill-opacity='.22'/%3E%3C/svg%3E\")";

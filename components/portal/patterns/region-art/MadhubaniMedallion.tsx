import type { FC } from 'react';
import { ML } from './constants';
import { Roundel } from './Roundel';
import type { MedallionProps } from './types';
import { px, py, ring } from './utils';

/* ─── Madhubani · Patna ─── */
function MadhuFish({ transform }: { transform?: string }) {
  return (
    <g transform={transform} strokeLinejoin="round">
      <path d="M8 20L2 13V27Z" fill="#c8102e" stroke={ML} strokeWidth={0.9} />
      <path d="M8 20Q22 9 38 20Q22 31 8 20Z" fill="#f6b51e" stroke={ML} strokeWidth={1} />
      <path d="M11.5 20Q22 12.4 34.5 20Q22 27.6 11.5 20Z" fill="none" stroke={ML} strokeWidth={0.7} />
      <path d="M17 16.4L25 23.6M21 15.2L28 21.6M17 23.6L25 16.4M21 24.8L28 18.4" stroke={ML} strokeWidth={0.55} />
      <circle cx="31.5" cy="19" r="1.7" fill="#fffaf0" stroke={ML} strokeWidth={0.7} />
      <circle cx="31.8" cy="19" r="0.7" fill={ML} />
    </g>
  );
}
export const MadhubaniMedallion: FC<MedallionProps> = (p) => (
  <Roundel {...p}>
    <circle cx="50" cy="50" r="48.5" fill="#c8102e" stroke={ML} strokeWidth={1} />
    <path d={ring(56).map((a) => `M${px(42, a)} ${py(42, a)}L${px(48, a + 4)} ${py(48, a + 4)}`).join('')} stroke={ML} strokeWidth={0.6} />
    <circle cx="50" cy="50" r="42" fill="#f7ecd2" stroke={ML} strokeWidth={1} />
    <circle cx="50" cy="50" r="39.5" fill="none" stroke={ML} strokeWidth={0.6} />
    {/* the pair of fish: plenty, and a good marriage */}
    <MadhuFish transform="translate(29 13) scale(1.08)" />
    <MadhuFish transform="rotate(180 50 50) translate(29 13) scale(1.08)" />
    {ring(6).map((a) => (
      <ellipse key={a} cx="50" cy="45.4" rx="2" ry="3.4" transform={`rotate(${a} 50 50)`} fill="#2f7d55" stroke={ML} strokeWidth={0.6} />
    ))}
    <circle cx="50" cy="50" r="2.4" fill="#f6b51e" stroke={ML} strokeWidth={0.6} />
  </Roundel>
);

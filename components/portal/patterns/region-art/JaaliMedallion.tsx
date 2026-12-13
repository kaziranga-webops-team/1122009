import type { FC } from 'react';
import { Roundel } from './Roundel';
import type { MedallionProps } from './types';
import { px, py, ring, star8 } from './utils';

/* ─── Mughal jaali · Delhi ─── */
export const JaaliMedallion: FC<MedallionProps> = (p) => (
  <Roundel {...p}>
    <circle cx="50" cy="50" r="49" fill="#9c3d26" />
    <circle cx="50" cy="50" r="45" fill="none" stroke="#f3e7d3" strokeWidth={2.4} />
    <path d={star8(38)} fill="#4a1a10" stroke="#f3e7d3" strokeWidth={2} strokeLinejoin="round" />
    {ring(8).map((a) => (
      <path key={a} d={`M${px(38, a)} ${py(38, a)}L${px(45, a)} ${py(45, a)}`} stroke="#f3e7d3" strokeWidth={2} />
    ))}
    <path d={star8(24)} fill="#f3e7d3" stroke="#d9c7a8" strokeWidth={0.8} strokeLinejoin="round" />
    {/* parchin kari: a flower inlaid in the marble */}
    {ring(4, 45).map((a) => (
      <ellipse key={`l${a}`} cx="50" cy="38.5" rx="2.2" ry="5" transform={`rotate(${a} 50 50)`} fill="#2f7d55" />
    ))}
    {ring(5).map((a) => (
      <ellipse key={a} cx="50" cy="44" rx="3.4" ry="5.6" transform={`rotate(${a} 50 50)`} fill="#c8102e" />
    ))}
    <circle cx="50" cy="50" r="3" fill="#f6b51e" />
  </Roundel>
);

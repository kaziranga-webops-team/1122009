import type { FC } from 'react';
import { Roundel } from './Roundel';
import type { MedallionProps } from './types';
import { px, py, ring } from './utils';

/* ─── Phulkari · Chandigarh ─── */
const PHUL_FLOSS = Array.from({ length: 22 }, (_, i) => {
  const y = 8.5 + i * 3.8;
  const half = Math.sqrt(Math.max(0, 42 * 42 - (y - 50) ** 2));
  return `M${(50 - half).toFixed(1)} ${y.toFixed(1)}H${(50 + half).toFixed(1)}`;
}).join('');
export const PhulkariMedallion: FC<MedallionProps> = (p) => (
  <Roundel {...p}>
    <circle cx="50" cy="50" r="49" fill="#7a1325" />
    <path
      d={ring(32)
        .map((a) => `M${px(48.5, a - 5.6)} ${py(48.5, a - 5.6)}L${px(44.5, a)} ${py(44.5, a)}L${px(48.5, a + 5.6)} ${py(48.5, a + 5.6)}Z`)
        .join('')}
      fill="#f6b51e"
    />
    {ring(8).map((a, i) => (
      <g key={a} transform={`rotate(${a} 50 50)`}>
        <path d="M50 44L41 27L50 9Z" fill={i % 2 ? '#f08a24' : '#f6b51e'} />
        <path d="M50 44L59 27L50 9Z" fill={i % 2 ? '#f6b51e' : '#f08a24'} />
      </g>
    ))}
    <path d="M50 40L60 50L50 60L40 50Z" fill="#e2387a" />
    <path d="M50 45L55 50L50 55L45 50Z" fill="#fffaf0" />
    {/* darning floats: phulkari is worked in long horizontal silk stitches */}
    <path d={PHUL_FLOSS} stroke="#5a0f0a" strokeWidth={0.45} opacity={0.45} />
  </Roundel>
);
